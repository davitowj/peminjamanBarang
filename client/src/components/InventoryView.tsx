import { useState, FormEvent } from 'react';
import { apiFetch } from '../api';
import { Item, ItemCondition, SessionUser, Stats } from '../types';

interface InventoryViewProps {
  items: Item[];
  stats: Stats;
  currentUser: SessionUser | null;
  onRefresh: () => Promise<void>;
  onNavigateLoans: () => void;
  onMessage: (type: 'success' | 'error', text: string) => void;
}

export default function InventoryView({
  items,
  stats,
  currentUser,
  onRefresh,
  onNavigateLoans,
  onMessage
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'available' | 'empty'>('all');
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [totalQty, setTotalQty] = useState(1);
  const [availableQty, setAvailableQty] = useState(1);
  const [condition, setCondition] = useState<ItemCondition>('baik');
  const [saving, setSaving] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      (item.description || '').toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (stockFilter === 'available') return item.available_qty > 0;
    if (stockFilter === 'empty') return item.available_qty === 0;
    return true;
  });

  function openNewForm() {
    setEditingItem(null);
    setName('');
    setDescription('');
    setTotalQty(1);
    setAvailableQty(1);
    setCondition('baik');
    setShowForm(true);
  }

  function openEditForm(item: Item) {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description || '');
    setTotalQty(item.total_qty);
    setAvailableQty(item.available_qty);
    setCondition(item.condition);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await apiFetch(`/api/items/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name,
            description,
            total_qty: totalQty,
            available_qty: availableQty,
            condition
          })
        });
        onMessage('success', 'Data barang berhasil diperbarui.');
      } else {
        await apiFetch('/api/items', {
          method: 'POST',
          body: JSON.stringify({
            name,
            description,
            total_qty: totalQty,
            condition
          })
        });
        onMessage('success', 'Barang baru berhasil ditambahkan.');
      }
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal menyimpan barang.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: Item) {
    if (!window.confirm(`Yakin ingin menghapus "${item.name}"?`)) return;
    try {
      await apiFetch(`/api/items/${item.id}`, { method: 'DELETE' });
      onMessage('success', 'Barang berhasil dihapus.');
      await onRefresh();
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Gagal menghapus barang.');
    }
  }

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="sge-card p-3 px-4">
            <div className="text-muted small">Jenis Barang</div>
            <div className="fs-3 fw-bold text-teal">{stats.totalItems}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="sge-card p-3 px-4">
            <div className="text-muted small">Pengguna Terdaftar</div>
            <div className="fs-3 fw-bold text-teal">{stats.totalUsers}</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="sge-card p-3 px-4">
            <div className="text-muted small">Transaksi Peminjaman</div>
            <div className="fs-3 fw-bold text-teal">{stats.totalLoans}</div>
          </div>
        </div>
      </div>

      {showForm && isAdmin && (
        <div className="sge-card mb-4">
          <div className="card-header bg-transparent py-3 px-4 border-bottom d-flex justify-content-between align-items-center">
            <span className="fw-bold text-teal">
              {editingItem ? 'Edit Barang' : 'Tambah Barang Baru'}
            </span>
            <button
              type="button"
              className="btn-close"
              onClick={() => setShowForm(false)}
            />
          </div>
          <div className="card-body p-4">
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Nama Barang *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Kondisi</label>
                  <select
                    className="form-select"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  >
                    <option value="baik">Baik</option>
                    <option value="rusak_ringan">Rusak Ringan</option>
                    <option value="rusak_berat">Rusak Berat</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Deskripsi / Kelengkapan</label>
                  <input
                    type="text"
                    className="form-control"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className={editingItem ? 'col-md-6' : 'col-12'}>
                  <label className="form-label">Jumlah Total *</label>
                  <input
                    type="number"
                    className="form-control"
                    min={1}
                    required
                    value={totalQty}
                    onChange={(e) => setTotalQty(Number(e.target.value))}
                  />
                </div>
                {editingItem && (
                  <div className="col-md-6">
                    <label className="form-label">Jumlah Tersedia *</label>
                    <input
                      type="number"
                      className="form-control"
                      min={0}
                      max={totalQty}
                      required
                      value={availableQty}
                      onChange={(e) => setAvailableQty(Number(e.target.value))}
                    />
                  </div>
                )}
              </div>
              <div className="mt-3 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-teal btn-sm" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="sge-card">
        <div className="p-3 px-4 border-bottom d-flex flex-wrap gap-3 justify-content-between align-items-center">
          <div>
            <div className="fw-bold text-teal fs-6">Daftar Barang Inventaris</div>
            <div className="text-muted small">
              Menampilkan {filteredItems.length} dari {items.length} jenis barang
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 align-items-center">
            <div className="d-flex gap-1 me-1">
              <button
                type="button"
                className={`sge-filter-chip ${stockFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStockFilter('all')}
              >
                Semua
              </button>
              <button
                type="button"
                className={`sge-filter-chip ${stockFilter === 'available' ? 'active' : ''}`}
                onClick={() => setStockFilter('available')}
              >
                Tersedia
              </button>
              <button
                type="button"
                className={`sge-filter-chip ${stockFilter === 'empty' ? 'active' : ''}`}
                onClick={() => setStockFilter('empty')}
              >
                Habis
              </button>
            </div>

            <input
              type="search"
              className="form-control form-control-sm"
              style={{ width: '210px' }}
              placeholder="Cari nama atau kelengkapan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {currentUser && (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={onNavigateLoans}
              >
                + Ajukan Peminjaman
              </button>
            )}
            {isAdmin && (
              <button type="button" className="btn btn-teal btn-sm" onClick={openNewForm}>
                + Tambah Barang
              </button>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table sge-table mb-0">
            <thead>
              <tr>
                <th style={{ width: '56px' }} className="text-center">No</th>
                <th>Barang &amp; Kelengkapan</th>
                <th style={{ width: '200px' }}>Ketersediaan Stok</th>
                <th style={{ width: '160px' }}>Kondisi</th>
                {isAdmin && <th style={{ width: '160px' }} className="text-end">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="text-center text-muted py-5">
                    Tidak ada barang yang sesuai dengan pencarian/filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, index) => {
                  const pct =
                    item.total_qty > 0
                      ? Math.round((item.available_qty / item.total_qty) * 100)
                      : 0;
                  const barColor =
                    item.available_qty === 0
                      ? '#dc2626'
                      : pct <= 40
                        ? '#d99000'
                        : '#1f636b';

                  return (
                    <tr key={item.id}>
                      <td className="text-center text-muted fw-semibold">{index + 1}</td>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          <span className="sge-item-avatar">
                            {item.name.charAt(0).toUpperCase()}
                          </span>
                          <div>
                            <div className="fw-bold text-dark">{item.name}</div>
                            <div className="text-muted small">
                              {item.description || 'Tidak ada keterangan tambahan'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-column gap-1">
                          <div className="d-flex justify-content-between align-items-center small" style={{ width: '110px' }}>
                            <span className="fw-bold" style={{ color: barColor }}>
                              {item.available_qty === 0 ? 'Habis' : `${item.available_qty} tersedia`}
                            </span>
                            <span className="text-muted">/ {item.total_qty}</span>
                          </div>
                          <div className="sge-stock-bar">
                            <div
                              className="sge-stock-fill"
                              style={{ width: `${pct}%`, backgroundColor: barColor }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        {item.condition === 'baik' && (
                          <span className="sge-pill sge-pill-good">
                            <span className="sge-pill-dot" />
                            Baik
                          </span>
                        )}
                        {item.condition === 'rusak_ringan' && (
                          <span className="sge-pill sge-pill-warn">
                            <span className="sge-pill-dot" />
                            Rusak Ringan
                          </span>
                        )}
                        {item.condition === 'rusak_berat' && (
                          <span className="sge-pill sge-pill-bad">
                            <span className="sge-pill-dot" />
                            Rusak Berat
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm me-1"
                            onClick={() => openEditForm(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleDelete(item)}
                          >
                            Hapus
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
