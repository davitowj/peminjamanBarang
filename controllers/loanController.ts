import { Request, Response } from 'express';
import { db } from '../db';
import { ItemRow, LoanItemDetail, LoanRow } from '../types';

export function listLoans(req: Request, res: Response): void {
  const currentUser = req.session.user!;
  const isAdmin = currentUser.role === 'admin';

  const loans = (isAdmin
    ? db.prepare(`
        SELECT l.*, u.name AS user_name, u.nim_or_id, u.phone
        FROM loans l
        JOIN users u ON u.id = l.user_id
        ORDER BY l.id DESC
      `).all()
    : db.prepare(`
        SELECT l.*
        FROM loans l
        WHERE l.user_id = ?
        ORDER BY l.id DESC
      `).all(currentUser.id)) as LoanRow[];

  const getLoanItems = db.prepare(`
    SELECT li.qty, i.name
    FROM loan_items li
    JOIN items i ON i.id = li.item_id
    WHERE li.loan_id = ?
  `);

  const loansWithItems = loans.map((loan) => ({
    ...loan,
    items: getLoanItems.all(loan.id) as LoanItemDetail[]
  }));

  res.json({ loans: loansWithItems });
}

export function createLoan(req: Request, res: Response): void {
  const currentUser = req.session.user!;
  const purpose = String(req.body.purpose || '').trim();
  const borrowDate = String(req.body.borrow_date || '');
  const dueDate = String(req.body.due_date || '');
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

  const requestedItems = rawItems
    .map((entry: { itemId?: unknown; qty?: unknown }) => ({
      itemId: parseInt(String(entry?.itemId || ''), 10),
      qty: parseInt(String(entry?.qty || ''), 10)
    }))
    .filter((entry: { itemId: number; qty: number }) => !Number.isNaN(entry.itemId) && !Number.isNaN(entry.qty) && entry.qty > 0);

  if (!purpose || !borrowDate || !dueDate) {
    res.status(400).json({ error: 'Keperluan, tanggal pinjam, dan tanggal kembali wajib diisi.' });
    return;
  }

  if (dueDate < borrowDate) {
    res.status(400).json({ error: 'Tanggal kembali tidak boleh lebih awal dari tanggal pinjam.' });
    return;
  }

  if (requestedItems.length === 0) {
    res.status(400).json({ error: 'Pilih minimal 1 barang dengan jumlah lebih dari 0.' });
    return;
  }

  for (const entry of requestedItems) {
    const item = db.prepare('SELECT id, name, available_qty FROM items WHERE id = ?').get(entry.itemId) as
      | Pick<ItemRow, 'id' | 'name' | 'available_qty'>
      | undefined;
    if (!item || entry.qty > item.available_qty) {
      res.status(400).json({ error: `Stok barang "${item ? item.name : 'tidak dikenal'}" tidak mencukupi.` });
      return;
    }
  }

  const createLoanTx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO loans (user_id, purpose, borrow_date, due_date, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(currentUser.id, purpose, borrowDate, dueDate);

    const insertDetail = db.prepare(`
      INSERT INTO loan_items (loan_id, item_id, qty)
      VALUES (?, ?, ?)
    `);
    for (const entry of requestedItems) {
      insertDetail.run(info.lastInsertRowid, entry.itemId, entry.qty);
    }
    return info.lastInsertRowid;
  });

  const loanId = createLoanTx();
  res.status(201).json({ loanId, message: 'Pengajuan peminjaman berhasil dikirim.' });
}

export function approveLoan(req: Request, res: Response): void {
  const loanId = parseInt(String(req.params.id), 10);

  try {
    const approveTx = db.transaction(() => {
      const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId) as LoanRow | undefined;
      if (!loan || loan.status !== 'pending') {
        throw new Error('Peminjaman tidak ditemukan atau sudah diproses.');
      }

      const details = db.prepare(`
        SELECT li.item_id, li.qty, i.name, i.available_qty
        FROM loan_items li
        JOIN items i ON i.id = li.item_id
        WHERE li.loan_id = ?
      `).all(loanId) as Array<{ item_id: number; qty: number; name: string; available_qty: number }>;

      for (const d of details) {
        if (d.available_qty < d.qty) {
          throw new Error(`Stok "${d.name}" tidak mencukupi (tersedia ${d.available_qty}, diminta ${d.qty}).`);
        }
      }

      const deductStock = db.prepare('UPDATE items SET available_qty = available_qty - ? WHERE id = ?');
      for (const d of details) {
        deductStock.run(d.qty, d.item_id);
      }

      db.prepare("UPDATE loans SET status = 'approved' WHERE id = ?").run(loanId);
    });

    approveTx();
    res.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyetujui peminjaman.';
    res.status(400).json({ error: message });
  }
}

export function rejectLoan(req: Request, res: Response): void {
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id) as LoanRow | undefined;
  if (!loan || loan.status !== 'pending') {
    res.status(400).json({ error: 'Peminjaman tidak ditemukan atau sudah diproses.' });
    return;
  }

  const notes = String(req.body?.notes || '').trim() || null;
  db.prepare("UPDATE loans SET status = 'rejected', notes = ? WHERE id = ?").run(notes, loan.id);
  res.json({ ok: true });
}

export function returnLoan(req: Request, res: Response): void {
  const loanId = parseInt(String(req.params.id), 10);

  try {
    const returnTx = db.transaction(() => {
      const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId) as LoanRow | undefined;
      if (!loan || loan.status !== 'approved') {
        throw new Error('Hanya peminjaman berstatus Dipinjam yang bisa dikembalikan.');
      }

      const details = db.prepare('SELECT item_id, qty FROM loan_items WHERE loan_id = ?').all(loanId) as Array<{
        item_id: number;
        qty: number;
      }>;
      const restoreStock = db.prepare(`
        UPDATE items
        SET available_qty = MIN(total_qty, available_qty + ?)
        WHERE id = ?
      `);
      for (const d of details) {
        restoreStock.run(d.qty, d.item_id);
      }

      const notes = String(req.body?.notes || '').trim() || loan.notes;
      db.prepare(`
        UPDATE loans
        SET status = 'returned', return_date = DATE('now', 'localtime'), notes = ?
        WHERE id = ?
      `).run(notes, loanId);
    });

    returnTx();
    res.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memproses pengembalian.';
    res.status(400).json({ error: message });
  }
}
