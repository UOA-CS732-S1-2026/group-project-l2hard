import { NavLink, Outlet, useNavigate } from 'react-router-dom';

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/restaurants', label: 'Restaurants', icon: '🏪' },
  { to: '/admin/menus', label: 'Menus', icon: '🍱' },
  { to: '/admin/feedback', label: 'Feedback', icon: '💬' },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#fdf5e6] text-stone-900 md:flex">
      <aside className="border-b border-orange-100 bg-white/80 p-5 backdrop-blur-xl md:min-h-screen md:w-72 md:border-b-0 md:border-r">
        <button type="button" onClick={() => navigate('/')} className="mb-8 text-left">
          <p className="text-2xl font-black text-orange-600">Forkcast Admin</p>
          <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Data control room</p>
        </button>

        <nav className="grid gap-2">
          {adminLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `rounded-2xl px-4 py-3 text-sm font-black transition ${
                  isActive
                    ? 'bg-orange-100 text-orange-800 shadow-sm'
                    : 'text-stone-500 hover:bg-orange-50 hover:text-orange-700'
                }`
              }
            >
              <span className="mr-2">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => navigate('/chat')}
          className="mt-8 w-full rounded-2xl border border-orange-200 bg-white px-4 py-3 text-sm font-black text-orange-700 transition hover:bg-orange-50"
        >
          Back to app
        </button>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
