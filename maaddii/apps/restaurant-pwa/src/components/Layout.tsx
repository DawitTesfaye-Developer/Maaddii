import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../contexts/AuthContext';
import { Icon } from './Icon';
import {
  Receipt, TrendingUp, UtensilsCrossed, Store, Banknote,
  Clock, Star, LogOut,
} from '../lib/icon';

const NAV = [
  { to: '/',            label: 'Orders',           icon: Receipt },
  { to: '/analytics',   label: 'Analytics',        icon: TrendingUp },
  { to: '/menu',        label: 'Menu editor',      icon: UtensilsCrossed },
  { to: '/storefront',  label: 'Storefront',       icon: Store },
  { to: '/payouts',     label: 'Payouts',          icon: Banknote },
  { to: '/history',     label: 'History',          icon: Clock },
  { to: '/reviews',     label: 'Reviews',          icon: Star },
];

export default function Layout() {
  const { user, merchant, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex p-3 gap-3 bg-slate-100">
      <aside className="w-60 bg-slate-900 text-slate-400 flex flex-col rounded-3xl shadow-float overflow-hidden shrink-0">
        {/* Brand + Merchant */}
        <div className="px-6 py-6 border-b border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <img src="/logo.svg" alt="Maaddii" className="w-9 h-9" />
            <div>
              <div className="text-white font-bold text-base tracking-tight">Maaddii</div>
              <div className="text-2xs text-slate-500 uppercase tracking-widest font-semibold">Merchant</div>
            </div>
          </div>

          {/* Merchant business */}
          <div className="p-3 bg-white/5 rounded-xl">
            <div className="text-white font-semibold text-sm truncate">{merchant?.name ?? 'My Business'}</div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={clsx(
                'w-1.5 h-1.5 rounded-full',
                merchant?.is_open ? 'bg-emerald-500' : 'bg-slate-500'
              )} />
              <span className="text-2xs font-bold uppercase tracking-wider text-slate-400">
                {merchant?.is_open ? 'Open' : 'Closed'}
              </span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-base font-medium transition-all duration-150',
                  isActive
                    ? 'bg-brand-500 text-white shadow-brand'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                )
              }
            >
              <Icon icon={icon} size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Account */}
        <div className="p-3 m-3 bg-white/5 rounded-2xl border border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-brand-500 text-white flex items-center justify-center text-sm font-bold shrink-0">
              {user?.name?.[0]?.toUpperCase() ?? 'M'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-white font-semibold text-sm truncate">{user?.name}</div>
              <div className="text-slate-500 text-2xs truncate tabular">{user?.phone}</div>
            </div>
          </div>
          <button
            onClick={async () => { await logout(); nav('/login'); }}
            className="w-full flex items-center justify-center gap-2 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Icon icon={LogOut} size={14} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto rounded-3xl bg-slate-50">
        <Outlet />
      </main>
    </div>
  );
}