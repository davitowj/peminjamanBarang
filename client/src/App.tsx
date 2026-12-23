import { useEffect, useState, useCallback } from 'react';
import { apiFetch } from './api';
import { Item, Loan, SessionUser, Stats } from './types';
import InventoryView from './components/InventoryView';
import LoansView from './components/LoansView';
import AuthView from './components/AuthView';

type Page = 'inventory' | 'loans' | 'login' | 'register';

export default function App() {
  const [page, setPage] = useState<Page>('inventory');
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [stats, setStats] = useState<Stats>({ totalItems: 0, totalUsers: 0, totalLoans: 0 });
  const [loans, setLoans] = useState<Loan[]>([]);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showMessage = useCallback((type: 'success' | 'error', text: string) => {
    setAlert({ type, text });
  }, []);

  const loadData = useCallback(async (activeUser?: SessionUser | null) => {
    const itemData = await apiFetch<{ items: Item[]; stats: Stats }>('/api/items');
    setItems(itemData.items);
    setStats(itemData.stats);

    const userToUse = activeUser !== undefined ? activeUser : currentUser;
    if (userToUse) {
      const loanData = await apiFetch<{ loans: Loan[] }>('/api/loans');
      setLoans(loanData.loans);
    } else {
      setLoans([]);
    }
  }, [currentUser]);

  useEffect(() => {
    async function init() {
      try {
        const authData = await apiFetch<{ user: SessionUser | null }>('/api/auth/me');
        setCurrentUser(authData.user);
        await loadData(authData.user);
      } catch (err) {
        showMessage('error', err instanceof Error ? err.message : 'Gagal memuat data awal.');
      }
    }
    init();
  }, []);

  async function handleLogout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    setLoans([]);
    setPage('inventory');
    showMessage('success', 'Anda telah logout.');
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <header className="sge-navbar-wrap">
        <div className="container">
          <nav className="sge-navbar d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3">
              <button
                type="button"
                className="btn btn-link text-decoration-none p-0 sge-brand fs-5"
                onClick={() => {
                  setAlert(null);
                  setPage('inventory');
                }}
              >
                Logistik SGE FILKOM
              </button>
              <div className="d-flex align-items-center gap-1">
                <button
                  type="button"
                  className={`sge-nav-link ${page === 'inventory' ? 'active' : ''}`}
                  onClick={() => {
                    setAlert(null);
                    setPage('inventory');
                  }}
                >
                  Inventaris
                </button>
                {currentUser && (
                  <button
                    type="button"
                    className={`sge-nav-link ${page === 'loans' ? 'active' : ''}`}
                    onClick={() => {
                      setAlert(null);
                      setPage('loans');
                    }}
                  >
                    Peminjaman
                  </button>
                )}
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              {currentUser ? (
                <>
                  <span className="small text-teal me-1">
                    <strong>{currentUser.name}</strong>
                    <span
                      className={`badge ms-2 ${
                        currentUser.role === 'admin'
                          ? 'bg-warning text-dark'
                          : 'badge-teal-soft'
                      }`}
                    >
                      {currentUser.role === 'admin' ? 'Admin' : 'Member'}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-teal btn-sm"
                    onClick={() => {
                      setAlert(null);
                      setPage('login');
                    }}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    onClick={() => {
                      setAlert(null);
                      setPage('register');
                    }}
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="container py-4 flex-grow-1">
        {page === 'inventory' && (
          <div className="row align-items-center g-4 mb-4">
            <div className="col-lg-6">
              <h1 className="sge-hero-title display-6 mb-2">
                Logistik &amp; Inventaris SGE FILKOM UB
              </h1>
              <p className="text-muted mb-0">
                Portal resmi pengecekan ketersediaan dan pengajuan peminjaman barang
                inventaris organisasi di lingkungan FILKOM UB.
              </p>
            </div>
            <div className="col-lg-6">
              <div className="sge-peach-card p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-bold text-teal">Tata Tertib Peminjaman</span>
                  <span className="text-teal small fw-semibold">01</span>
                </div>
                <hr className="my-2 opacity-25" />
                <ul className="small mb-0 ps-3">
                  <li>Pengajuan diproses maksimal 1x24 jam oleh Biro Logistik.</li>
                  <li>Pengambilan &amp; pengembalian barang dilakukan di Sekretariat SGE FILKOM.</li>
                  <li>Wajib menjaga kondisi dan kelengkapan barang selama masa pinjam.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {alert && (
          <div
            className={`alert ${alert.type === 'success' ? 'alert-success' : 'alert-danger'} d-flex justify-content-between align-items-center`}
            role="alert"
          >
            <span>{alert.text}</span>
            <button
              type="button"
              className="btn-close"
              onClick={() => setAlert(null)}
            />
          </div>
        )}

        {page === 'inventory' && (
          <InventoryView
            items={items}
            stats={stats}
            currentUser={currentUser}
            onRefresh={() => loadData()}
            onNavigateLoans={() => setPage('loans')}
            onMessage={showMessage}
          />
        )}

        {page === 'loans' && currentUser && (
          <LoansView
            loans={loans}
            items={items}
            currentUser={currentUser}
            onRefresh={() => loadData()}
            onMessage={showMessage}
          />
        )}

        {(page === 'login' || page === 'register') && (
          <AuthView
            mode={page}
            onSwitchMode={(m) => setPage(m)}
            onLoginSuccess={async (user) => {
              setCurrentUser(user);
              await loadData(user);
              setPage('inventory');
            }}
            onMessage={showMessage}
          />
        )}
      </main>

      <footer className="py-3 border-top" style={{ borderColor: 'var(--sge-border)' }}>
        <div className="container d-flex flex-wrap justify-content-between align-items-center small text-muted">
          <span>&copy; 2026 Biro Logistik &amp; Inventaris — SGE FILKOM UB</span>
          <span>Fakultas Ilmu Komputer Universitas Brawijaya</span>
        </div>
      </footer>
    </div>
  );
}
