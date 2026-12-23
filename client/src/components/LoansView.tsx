import { useState, FormEvent } from 'react';
import { apiFetch } from '../api';
import { Item, Loan, SessionUser } from '../types';

interface LoansViewProps {
  loans: Loan[];
  items: Item[];
  currentUser: SessionUser;
  onRefresh: () => Promise<void>;
  onMessage: (type: 'success' | 'error', text: string) => void;
}

export default function LoansView({
  loans,
  items,
  currentUser,
  onRefresh,
  onMessage
}: LoansViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const today = new Date().toISOString().slice(0, 10);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);

  const [purpose, setPurpose] = useState('');
  const [borrowDate, setBorrowDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);

  const availableItems = items.filter((item) => item.available_qty > 0);

  function isOverdue(loan: Loan): boolean {
    return loan.status === 'approved' && loan.due_date < today;
  }

  function formatWaUrl(phone?: string): string | null {
    if (!phone) return null;
    const digits = phone.replace(/\D/g, '');
    if (!digits) return null;
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
  }

  const filteredLoans = loans.filter((loan) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'overdue') return isOverdue(loan);
    return loan.status === statusFilter;
  });

  function handleExportCsv() {
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const headers = [
      'No',
      ...(isAdmin ? ['Peminjam', 'NIM/ID', 'No WA'] : []),
      'Keperluan',
      'Barang',
      'Tgl Pinjam',
      'Batas Kembali',
      'Tgl Dikembalikan',
      'Status',
      'Catatan'
    ];
    const rows = filteredLoans.map((loan, idx) => {
      const itemsText = loan.items.map((i) => `${i.name} (${i.qty})`).join('; ');
      const statusLabel = isOverdue(loan) ? 'Terlambat' : loan.status;
      return [
        String(idx + 1),
        ...(isAdmin
          ? [loan.user_name || '', loan.nim_or_id || '', loan.phone || '']
          : []),
        loan.purpose,
        itemsText,
        loan.borrow_date,
        loan.due_date,
        loan.return_date || '-',
        statusLabel,
        loan.notes || ''
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rekap-peminjaman-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCreateLoan(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedItems = Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({ itemId: Number(itemId), qty }));

      await apiFetch('/api/loans', {
        method: 'POST',
        body: JSON.stringify({
          purpose,
          borrow_date: borrowDate,
          due_date: dueDate,
          items: selectedItems
        })
      });

      setPurpose('');
      setQuantities({});
      setShowForm(false);
      onMessage('success', 'Pengajuan peminjaman berhasil dikirim.');
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal mengirim pengajuan.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove(loanId: number) {
    try {
      await apiFetch(`/api/loans/${loanId}/approve`, { method: 'POST' });
      onMessage('success', 'Peminjaman disetujui dan stok telah dikurangi.');
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal menyetujui.');
    }
  }

  async function handleReject(loanId: number) {
    const notes = window.prompt('Alasan penolakan (opsional):') ?? undefined;
    if (notes === undefined) return;
    try {
      await apiFetch(`/api/loans/${loanId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ notes })
      });
      onMessage('success', 'Pengajuan peminjaman ditolak.');
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal menolak.');
    }
  }

  async function handleReturn(loanId: number) {
    const notes = window.prompt('Catatan kondisi barang saat kembali (opsional):') ?? undefined;
    if (notes === undefined) return;
    try {
      await apiFetch(`/api/loans/${loanId}/return`, {
        method: 'POST',
        body: JSON.stringify({ notes })
      });
      onMessage('success', 'Barang berhasil dikembalikan dan stok telah dipulihkan.');
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal memproses pengembalian.');
    }
  }

  return (
    <>
      {showForm && (
        <div className="sge-card mb-4">
          <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
            <span className="fw-semibold">Form Pengajuan Peminjaman Barang</span>
            <button
              type="button"
              className="btn-close"
              onClick={() => setShowForm(false)}
            />
          </div>
          <div className="card-body">
            <form onSubmit={handleCreateLoan}>
              <div className="mb-3">
                <label className="form-label">Keperluan / Nama Acara *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Contoh: Seminar Himpunan di Aula Utama"
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label">Tanggal Pinjam *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={borrowDate}
                    onChange={(e) => setBorrowDate(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Rencana Tanggal Kembali *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="table-responsive mb-3">
                <table className="table table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Barang</th>
                      <th className="text-center">Tersedia</th>
                      <th style={{ width: '130px' }}>Jumlah Pinjam</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableItems.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-center text-muted py-3">
                          Tidak ada barang yang sedang tersedia.
                        </td>
                      </tr>
                    ) : (
                      availableItems.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="fw-medium">{item.name}</div>
                            <div className="text-muted small">{item.description || ''}</div>
                          </td>
                          <td className="text-center">
                            <span className="badge badge-teal-soft">
                              {item.available_qty}
                            </span>
                          </td>
                          <td>
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              min={0}
                              max={item.available_qty}
                              value={quantities[item.id] || 0}
                              onChange={(e) =>
                                setQuantities((prev) => ({
                                  ...prev,
                                  [item.id]: Number(e.target.value)
                                }))
                              }
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-teal btn-sm"
                  disabled={submitting || availableItems.length === 0}
                >
                  {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="sge-card">
        <div className="card-header bg-transparent d-flex flex-wrap gap-2 justify-content-between align-items-center py-3 px-4 border-bottom">
          <span className="fw-bold text-teal">
            {isAdmin ? 'Semua Transaksi Peminjaman' : 'Riwayat Peminjaman Saya'}
          </span>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <select
              className="form-select form-select-sm"
              style={{ width: '170px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="approved">Dipinjam</option>
              <option value="overdue">Terlambat</option>
              <option value="returned">Dikembalikan</option>
              <option value="rejected">Ditolak</option>
            </select>
            {isAdmin && filteredLoans.length > 0 && (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={handleExportCsv}
              >
                Ekspor CSV
              </button>
            )}
            <button
              type="button"
              className="btn btn-teal btn-sm"
              onClick={() => setShowForm((v) => !v)}
            >
              + Ajukan Peminjaman
            </button>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>#</th>
                {isAdmin && <th>Peminjam</th>}
                <th>Keperluan</th>
                <th>Barang Dipinjam</th>
                <th>Tanggal</th>
                <th>Status</th>
                {isAdmin && <th className="text-end">Aksi Admin</th>}
              </tr>
            </thead>
            <tbody>
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 5} className="text-center text-muted py-4">
                    Belum ada data peminjaman pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan, index) => (
                  <tr key={loan.id}>
                    <td>{index + 1}</td>
                    {isAdmin && (
                      <td>
                        <div className="fw-medium">{loan.user_name}</div>
                        <div className="text-muted small d-flex align-items-center gap-2">
                          <span>{loan.nim_or_id}</span>
                          {formatWaUrl(loan.phone) ? (
                            <a
                              href={formatWaUrl(loan.phone)!}
                              target="_blank"
                              rel="noreferrer"
                              className="text-success fw-semibold text-decoration-none"
                            >
                              WA: {loan.phone}
                            </a>
                          ) : (
                            <span>{loan.phone}</span>
                          )}
                        </div>
                      </td>
                    )}
                    <td>
                      <div className="fw-medium">{loan.purpose}</div>
                      {loan.notes && (
                        <div className="text-muted small">Catatan: {loan.notes}</div>
                      )}
                    </td>
                    <td>
                      <ul className="list-unstyled mb-0 small">
                        {loan.items.map((item, idx) => (
                          <li key={idx}>
                            • {item.name} (<strong>{item.qty}</strong>)
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="small">
                      <div>Pinjam: {loan.borrow_date}</div>
                      <div>Kembali: {loan.due_date}</div>
                      {loan.return_date && (
                        <div className="text-success">Dikembalikan: {loan.return_date}</div>
                      )}
                    </td>
                    <td>
                      {loan.status === 'pending' && (
                        <span className="badge bg-warning text-dark">Menunggu</span>
                      )}
                      {loan.status === 'approved' && !isOverdue(loan) && (
                        <span className="badge bg-primary">Dipinjam</span>
                      )}
                      {isOverdue(loan) && (
                        <span className="badge bg-danger">Terlambat</span>
                      )}
                      {loan.status === 'returned' && (
                        <span className="badge bg-success">Dikembalikan</span>
                      )}
                      {loan.status === 'rejected' && (
                        <span className="badge bg-secondary">Ditolak</span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="text-end">
                        {loan.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm me-1"
                              onClick={() => handleApprove(loan.id)}
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleReject(loan.id)}
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {loan.status === 'approved' && (
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => handleReturn(loan.id)}
                          >
                            Tandai Kembali
                          </button>
                        )}
                        {(loan.status === 'returned' || loan.status === 'rejected') && (
                          <span className="text-muted small">-</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
