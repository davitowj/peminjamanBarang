import express from 'express';
import session from 'express-session';
import { db } from './db';
import authRoutes from './routes/authRoutes';
import itemRoutes from './routes/itemRoutes';
import loanRoutes from './routes/loanRoutes';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware untuk membaca request JSON & form
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware session untuk menyimpan status login pengguna
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'peminjaman-barang-secret-lokal',
    resave: false,
    saveUninitialized: false
  })
);

// Daftarkan semua route API
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/loans', loanRoutes);

// Endpoint cek kesehatan server & koneksi database
app.get('/health', (_req, res) => {
  const row = db.prepare('SELECT 1 AS db_ok').get() as { db_ok: number };
  res.json({ status: 'ok', db: row.db_ok === 1 ? 'connected' : 'error' });
});

app.listen(PORT, () => {
  console.log(`Backend API berjalan di http://localhost:${PORT}`);
});
