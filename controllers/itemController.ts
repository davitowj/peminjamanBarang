import { Request, Response } from 'express';
import { db } from '../db';
import { ItemRow } from '../types';

export function listItems(_req: Request, res: Response): void {
  const items = db.prepare('SELECT * FROM items ORDER BY id DESC').all() as ItemRow[];
  const totalUsers = (db.prepare('SELECT COUNT(*) AS total FROM users').get() as { total: number }).total;
  const totalLoans = (db.prepare('SELECT COUNT(*) AS total FROM loans').get() as { total: number }).total;

  res.json({
    items,
    stats: {
      totalItems: items.length,
      totalUsers,
      totalLoans
    }
  });
}

export function createItem(req: Request, res: Response): void {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const totalQty = parseInt(String(req.body.total_qty || ''), 10);
  const condition = String(req.body.condition || 'baik');

  if (!name || Number.isNaN(totalQty) || totalQty < 1) {
    res.status(400).json({ error: 'Nama barang wajib diisi dan jumlah minimal 1.' });
    return;
  }

  const info = db.prepare(`
    INSERT INTO items (name, description, total_qty, available_qty, condition)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, description, totalQty, totalQty, condition);

  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(info.lastInsertRowid) as ItemRow;
  res.status(201).json({ item });
}

export function updateItem(req: Request, res: Response): void {
  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as ItemRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Barang tidak ditemukan.' });
    return;
  }

  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const totalQty = parseInt(String(req.body.total_qty || ''), 10);
  const availableQty = parseInt(String(req.body.available_qty ?? ''), 10);
  const condition = String(req.body.condition || 'baik');

  if (
    !name ||
    Number.isNaN(totalQty) ||
    totalQty < 1 ||
    Number.isNaN(availableQty) ||
    availableQty < 0 ||
    availableQty > totalQty
  ) {
    res.status(400).json({
      error: 'Pastikan nama terisi, jumlah total minimal 1, dan jumlah tersedia antara 0 sampai jumlah total.'
    });
    return;
  }

  db.prepare(`
    UPDATE items
    SET name = ?, description = ?, total_qty = ?, available_qty = ?, condition = ?
    WHERE id = ?
  `).run(name, description, totalQty, availableQty, condition, existing.id);

  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(existing.id) as ItemRow;
  res.json({ item });
}

export function deleteItem(req: Request, res: Response): void {
  try {
    const result = db.prepare('DELETE FROM items WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Barang tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: 'Barang tidak bisa dihapus karena masih ada di riwayat peminjaman.' });
  }
}
