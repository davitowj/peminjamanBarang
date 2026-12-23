import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';

const dbPath = path.join(__dirname, 'database.sqlite');
export const db = new Database(dbPath);

// Aktifkan foreign key constraint di SQLite
db.pragma('foreign_keys = ON');

/**
 * Hash password sederhana menggunakan crypto bawaan Node.js.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Memverifikasi password input dengan hash yang tersimpan di database.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHash] = (storedHash || '').split(':');
  if (!salt || !originalHash) return false;
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const originalBuffer = Buffer.from(originalHash, 'hex');
  if (hashBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, originalBuffer);
}

/**
 * Membuat tabel-tabel utama jika belum ada, lalu mengisi data awal (seed).
 */
function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      nim_or_id TEXT NOT NULL,
      phone TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'member')) DEFAULT 'member',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      total_qty INTEGER NOT NULL DEFAULT 1,
      available_qty INTEGER NOT NULL DEFAULT 1,
      condition TEXT NOT NULL CHECK (condition IN ('baik', 'rusak_ringan', 'rusak_berat')) DEFAULT 'baik',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      purpose TEXT NOT NULL,
      borrow_date DATE NOT NULL,
      due_date DATE NOT NULL,
      return_date DATE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'returned')) DEFAULT 'pending',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS loan_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE RESTRICT
    );
  `);

  const userCount = (db.prepare('SELECT COUNT(*) AS total FROM users').get() as { total: number }).total;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password, nim_or_id, phone, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertUser.run('Pengurus Logistik', 'admin@kampus.ac.id', hashPassword('admin123'), 'ORG-001', '081234567890', 'admin');
    insertUser.run('Budi Santoso', 'budi@kampus.ac.id', hashPassword('budi123'), '21010045', '081298765432', 'member');
  }

  const itemCount = (db.prepare('SELECT COUNT(*) AS total FROM items').get() as { total: number }).total;
  if (itemCount === 0) {
    const insertItem = db.prepare(`
      INSERT INTO items (name, description, total_qty, available_qty, condition)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertItem.run('Proyektor Epson EB-X500', 'Proyektor HDMI + kabel VGA & tas', 2, 2, 'baik');
    insertItem.run('Mic Wireless Shure', 'Set 2 mic genggam + receiver', 4, 4, 'baik');
    insertItem.run('Speaker Portable 12 Inch', 'Dilengkapi bluetooth & tripod stand', 2, 2, 'baik');
    insertItem.run('Kabel Roll 15 Meter', 'Stop kontak 4 lubang', 5, 5, 'baik');
  }
}

initDatabase();
