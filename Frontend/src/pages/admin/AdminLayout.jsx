import { createElement } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, ChefHat, LayoutDashboard, MessageSquareHeart, Settings, Soup } from 'lucide-react';
import Navbar from '../../component/Navbar.jsx';

const links = [
  { to: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/admin/restaurants', label: 'Restaurants', Icon: ChefHat },
  { to: '/admin/menus', label: 'Menus', Icon: Soup },
  { to: '/admin/feedback', label: 'Feedback', Icon: MessageSquareHeart },
];

export default function AdminLayout() {
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <Navbar />
      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-95">
          <img src="/menu-bg.png" alt="" aria-hidden="true" className="h-full w-full object-cover object-[center_top]" />
        </div>
        <div className="mx-auto max-w-7xl rounded-[2rem] border border-white/70 bg-white/45 p-3 shadow-[0_24px_80px_-42px_rgba(120,80,30,0.55)] backdrop-blur-xl sm:p-4 lg:p-5">
          <div className="mb-4 rounded-[1.5rem] border border-white/80 bg-white/95 px-4 py-3 shadow-sm sm:flex sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-sm">
                <BarChart3 size={23} strokeWidth={2.6} />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-orange-600">Forkcast Admin</p>
                <h1 className="font-brand text-2xl font-black text-stone-950 sm:text-3xl">Management Console</h1>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-stone-400 sm:mt-0">
              <Settings size={16} />
              Live operations
            </div>
          </div>

          <div className="grid min-h-[calc(100vh-12rem)] gap-4 lg:grid-cols-[17rem_1fr]">
            <aside className="rounded-[1.6rem] border border-orange-100/70 bg-white/62 p-3 text-stone-800 shadow-sm backdrop-blur-xl">
              <nav className="grid gap-2">
                {links.map(({ to, label, Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/admin'}
                    className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-black transition ${
                      isActive
                        ? 'bg-orange-600 text-white shadow-[0_10px_22px_-14px_rgba(234,88,12,0.75)]'
                        : 'text-stone-500 hover:bg-orange-50 hover:text-orange-700'
                    }`}
                  >
                    {createElement(Icon, { size: 19, strokeWidth: 2.5 })}
                    {label}
                  </NavLink>
                ))}
              </nav>
              <div className="mt-5 rounded-2xl border border-orange-100 bg-orange-50/80 p-4">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Admin Mode</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-stone-500">Manage restaurant data, menu availability, and feedback without leaving the Forkcast workspace.</p>
              </div>
            </aside>

            <section className="min-w-0">
              <Outlet />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
