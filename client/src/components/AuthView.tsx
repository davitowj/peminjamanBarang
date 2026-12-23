import { useState, FormEvent } from 'react';
import { apiFetch } from '../api';
import { SessionUser } from '../types';

interface AuthViewProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onLoginSuccess: (user: SessionUser) => Promise<void>;
  onMessage: (type: 'success' | 'error', text: string) => void;
}

export default function AuthView({
  mode,
  onSwitchMode,
  onLoginSuccess,
  onMessage
}: AuthViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nimOrId, setNimOrId] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const data = await apiFetch<{ user: SessionUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        onMessage('success', `Berhasil login sebagai ${data.user.name}.`);
        await onLoginSuccess(data.user);
      } else {
        await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            nim_or_id: nimOrId,
            phone,
            password
          })
        });
        onMessage('success', 'Akun berhasil dibuat, silakan login.');
        setPassword('');
        onSwitchMode('login');
      }
    } catch (err) {
      onMessage('error', err instanceof Error ? err.message : 'Autentikasi gagal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="row justify-content-center py-4">
      <div className="col-md-5">
        <div className="sge-card">
          <div className="card-header bg-transparent border-bottom py-3 px-4">
            <h1 className="h5 mb-0 fw-bold text-teal">
              {mode === 'login' ? 'Masuk ke Akun' : 'Daftar Anggota Baru'}
            </h1>
          </div>
          <div className="card-body p-4">
            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <>
                  <div className="mb-3">
                    <label className="form-label">Nama Lengkap *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">NIM / ID Anggota *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={nimOrId}
                        onChange={(e) => setNimOrId(e.target.value)}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">No. WhatsApp *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="mb-3">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-control"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@student.ub.ac.id"
                />
              </div>

              <div className="mb-4">
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  minLength={mode === 'register' ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-teal w-100 mb-3" disabled={loading}>
                {loading ? 'Memproses...' : mode === 'login' ? 'Login' : 'Daftar'}
              </button>
            </form>

            <div className="text-center small">
              {mode === 'login' ? (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-teal fw-semibold"
                    onClick={() => onSwitchMode('register')}
                  >
                    Daftar sebagai Anggota
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-teal fw-semibold"
                    onClick={() => onSwitchMode('login')}
                  >
                    Login di sini
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
