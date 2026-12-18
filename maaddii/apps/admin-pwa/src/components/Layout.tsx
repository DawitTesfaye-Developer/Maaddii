import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../contexts/AuthContext';

const NAV = [
  { to: '/', label: 'Overview', icon: '📊' },
  { to: '/live', label: 'Live Ops', icon: '🗺️' },
  { to: '/orders', label: 'Orders', icon: '🧾' },
  { to: '/merchants', label: 'Merchants', icon: '🏪' },
  { to: '/riders', label: 'Riders', icon: '🛵' },
  { to: '/finance', label: 'Finance', icon: '💰' },
  { to: '/payouts', label: 'Payouts', icon: '💵' },
  { to: '/analytics', label: 'Analytics', icon: '📈' },
  { to: '/audit', label: 'Audit Log', icon: '📜' },
  { to: '/health', label: 'System', icon: '💚' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex p-4 gap-4 bg-surface">
      {/* Floating Dark Sidebar */}
      <aside className="w-64 bg-ink text-slate-300 flex flex-col rounded-3xl shadow-float overflow-hidden shrink-0">
        <div className="px-6 py-8">
          <div className="text-white font-extrabold text-2xl tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-brand rounded-xl flex items-center justify-center shadow-lg shadow-brand/30">M</div>
            Maaddii
          </div>
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 ml-10">Admin Console</div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                isActive 
                  ? 'bg-brand text-white shadow-md shadow-brand/20 scale-[1.02]' 
                  : 'hover:bg-white/5 hover:text-white'
              )}>
              <span className="text-lg">{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 m-4 bg-white/5 rounded-2xl border border-white/10">
          <div className="text-white font-semibold text-sm truncate">{user?.name}</div>
          <div className="text-slate-400 text-xs truncate mb-3">{user?.phone}</div>
          <button onClick={async () => { await logout(); nav('/login'); }}
            className="w-full py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors">
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto rounded-3xl bg-surface relative">
        <Outlet />
      </main>
    </div>
  );
}