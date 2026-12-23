import { Request, Response } from 'express';
import { db, hashPassword, verifyPassword } from '../db';
import { UserRow } from '../types';

export function me(req: Request, res: Response): void {
  res.json({ user: req.session.user || null });
}

export function login(req: Request, res: Response): void {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email) as UserRow | undefined;
  if (!user || !verifyPassword(password, user.password)) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };

  res.json({ user: req.session.user });
}

export function register(req: Request, res: Response): void {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const nimOrId = String(req.body.nim_or_id || '').trim();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');

  if (!name || !email || !nimOrId || !phone || password.length < 6) {
    res.status(400).json({ error: 'Semua field wajib diisi dan password minimal 6 karakter.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
  if (existing) {
    res.status(400).json({ error: 'Email sudah terdaftar. Silakan gunakan email lain.' });
    return;
  }

  db.prepare(`
    INSERT INTO users (name, email, password, nim_or_id, phone, role)
    VALUES (?, ?, ?, ?, ?, 'member')
  `).run(name, email, hashPassword(password), nimOrId, phone);

  res.status(201).json({ message: 'Akun berhasil dibuat, silakan login.' });
}

export function logout(req: Request, res: Response): void {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
}
