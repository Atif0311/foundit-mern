import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Compass, HandHelping, LayoutDashboard, LogIn, LogOut, Menu, Search, SearchX, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const NAV = [
  { to: '/', label: 'Browse items', icon: Search, end: true },
  { to: '/report/lost', label: 'Report lost', icon: SearchX },
  { to: '/report/found', label: 'Report found', icon: Compass },
  { to: '/claims', label: 'Claims', icon: HandHelping },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false); // mobile drawer

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-900 text-slate-300">
      <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-6 py-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
          <Search className="h-5 w-5" />
        </span>
        <span className="text-lg font-semibold text-white">FoundIt</span>
      </Link>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-violet-600/20 text-violet-200' : 'hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        {user ? (
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-semibold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
            </div>
            <button onClick={handleLogout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link to="/login" onClick={() => setOpen(false)} className="btn-primary w-full">
            <LogIn className="h-4 w-4" /> Log in
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-ink-900/80 sm:px-8">
          <button onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 dark:border-white/10 dark:bg-ink-800 dark:text-slate-300 lg:hidden">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <p className="hidden text-sm text-slate-500 dark:text-slate-400 lg:block">Smart Lost &amp; Found Platform</p>
          <ThemeToggle />
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
