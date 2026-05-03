import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../../component/Navbar.jsx';

const links = [
  { to: '/admin', label: 'Dashboard' },
  { to: '/admin/restaurants', label: 'Restaurants' },
  { to: '/admin/menus', label: 'Menus' },
  { to: '/admin/feedback', label: 'Feedback' },
];

export default function AdminLayout() {
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <Navbar />
      <main className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 rounded-3xl border border-orange-100 bg-white/80 p-5 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-orange-600">Forkcast Admin</p>
            <h1 className="mt-1 text-3xl font-black text-stone-900">Management Console</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/admin'} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-black ${isActive ? 'bg-orange-600 text-white' : 'bg-orange-50 text-orange-700'}`}>
                  {link.label}
                </NavLink>
              ))}
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
