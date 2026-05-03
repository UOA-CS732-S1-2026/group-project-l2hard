import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import { clearAuth, getStoredUser, isLoggedIn } from '../utils/auth.js';

// 保留你原来的 NavItem 风格
const NavItem = ({ icon, label, active = false, onClick }) => (
  <div
    onClick={onClick}
    className={`
      flex items-center gap-3.5 px-4 py-3 rounded-2xl cursor-pointer transition-all duration-300 group
      ${active
        ? 'bg-gradient-to-r from-orange-100 to-orange-50 text-orange-800 font-extrabold shadow-[0_4px_15px_-3px_rgba(249,115,22,0.15)] border border-orange-200/60'
        : 'text-stone-500 hover:bg-orange-50/50 hover:text-orange-700 font-semibold border border-transparent'}
    `}
  >
    <span
      className={`text-xl transition-transform duration-300 ${
        active
          ? 'scale-110 drop-shadow-sm'
          : 'grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-110'
      }`}
    >
      {icon}
    </span>
    <span className="text-[15px] tracking-tight">{label}</span>
  </div>
);

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const user = useMemo(() => getStoredUser(), []);
  const loggedIn = isLoggedIn();
  const isAdmin = user?.role === 'admin';

  const goTo = (path) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const handleLogout = (event) => {
    event.stopPropagation();
    clearAuth();
    setIsMobileMenuOpen(false);
    navigate('/login');
  };

  const isHome = location.pathname === '/';
  const isChat = location.pathname === '/chat';
  const isDashboard = location.pathname === '/dashboard';
  const isFeedback = location.pathname === '/feedback';
  const isPreferences = location.pathname === '/preferences';
  const isFavorites = location.pathname === '/favorites';
  const isHistory = location.pathname === '/history';
  const isOurStory = location.pathname === '/our-story';
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <aside className="w-full md:w-64 bg-[#f8f3ea]/95 md:bg-[#f8f3ea]/95 backdrop-blur-xl border-b md:border-b-0 md:border-r border-orange-100/50 flex flex-col md:p-6 h-auto md:h-screen shrink-0 sticky top-0 z-50 transition-all">
      <div className="flex items-center justify-between p-4 md:p-0 md:mb-10">
        <div
          className="flex items-center gap-3 md:px-2 cursor-pointer group"
          onClick={() => goTo('/')}
        >
          <span className="text-3xl md:text-2xl drop-shadow-sm group-hover:scale-105 transition-transform">
            🍽️
          </span>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-600 to-orange-400 tracking-tight leading-none mb-0.5">
              Forkcast
            </h1>
            <p className="text-[10px] font-extrabold text-stone-400 tracking-widest uppercase">
              Campus food AI
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 text-stone-500 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-colors"
        >
          {isMobileMenuOpen ? (
            <X size={24} strokeWidth={2.5} />
          ) : (
            <Menu size={24} strokeWidth={2.5} />
          )}
        </button>
      </div>

      <div
        className={`
          ${
            isMobileMenuOpen
              ? 'absolute top-full left-0 w-full bg-white/95 backdrop-blur-xl border-b border-orange-100 shadow-2xl flex p-5'
              : 'hidden'
          }
          md:static md:flex md:w-auto md:bg-transparent md:border-none md:shadow-none md:p-0
          flex-col flex-1 z-40 max-h-[85vh] overflow-y-auto custom-scrollbar
        `}
      >
        <nav className="flex flex-col gap-1.5 mb-8">
          <NavItem icon="🏠" label="Home" onClick={() => goTo('/')} active={isHome} />
          <NavItem icon="💬" label="Chat" onClick={() => goTo('/chat')} active={isChat} />
          <NavItem icon="📊" label="Dashboard" onClick={() => goTo('/dashboard')} active={isDashboard} />
          <NavItem icon="📖" label="Our Story" onClick={() => goTo('/our-story')} active={isOurStory} />
          <NavItem icon="💡" label="Feedback" onClick={() => goTo('/feedback')} active={isFeedback} />
          {isAdmin ? (
            <NavItem icon="🛠️" label="Admin" onClick={() => goTo('/admin')} active={isAdminPage} />
          ) : null}
        </nav>

        <div className="flex items-center gap-3 mb-6 px-3">
          <div className="h-px bg-gradient-to-r from-transparent via-stone-200 to-transparent flex-1"></div>
          <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest bg-stone-50 px-2 py-0.5 rounded-full">
            Your Food Hub
          </span>
          <div className="h-px bg-gradient-to-r from-stone-200 via-stone-200 to-transparent flex-1"></div>
        </div>

        <nav className="flex flex-col gap-1.5 mb-8 md:mb-0">
          <NavItem icon="⚙️" label="Preferences" onClick={() => goTo('/preferences')} active={isPreferences} />
          <NavItem icon="❤️" label="Favorites" onClick={() => goTo('/favorites')} active={isFavorites} />
          <NavItem icon="🕒" label="History" onClick={() => goTo('/history')} active={isHistory} />
        </nav>

        <div className="mt-auto md:pt-6 border-t border-stone-100/80">
          {loggedIn ? (
            <div className="flex items-center gap-3 p-3 bg-gradient-to-br from-stone-50 to-white rounded-2xl border border-stone-200 transition-all duration-300 group">
              <img
                src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                alt="Avatar"
                className="w-11 h-11 rounded-full border-2 border-white bg-amber-100"
              />

              <div className="flex flex-col justify-center min-w-0">
                <span className="text-[15px] font-extrabold text-stone-700 leading-none mb-1 truncate">
                  {user?.username || 'User'}
                </span>
                <span className="text-[11px] font-semibold text-stone-400 tracking-wide truncate">
                  {user?.email || 'Logged in'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="ml-auto mr-1 rounded-full p-2 text-stone-400 hover:text-red-500 hover:bg-white transition-all duration-300"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div
              onClick={() => goTo('/login')}
              className="flex items-center gap-3 p-3 bg-gradient-to-br from-stone-50 to-white rounded-2xl cursor-pointer hover:shadow-lg hover:shadow-orange-500/10 border border-stone-200 hover:border-orange-300 transition-all duration-300 group"
            >
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition-transform">
                🏠
              </div>

              <div className="flex flex-col justify-center">
                <span className="text-[15px] font-extrabold text-stone-700 leading-none mb-1 group-hover:text-orange-600 transition-colors">
                  Sign In
                </span>
                <span className="text-[11px] font-semibold text-stone-400 tracking-wide group-hover:text-orange-500 transition-colors">
                  Access your saved picks
                </span>
              </div>

              <span className="ml-auto mr-1 text-stone-300 group-hover:text-orange-500 group-hover:translate-x-1 transition-all duration-300 font-bold">
                →
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
