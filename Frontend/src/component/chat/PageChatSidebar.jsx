import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Home,
  History,
  LogOut,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatChatDateTime } from '../../utils/date.js';
import { clearAuth, getStoredUser, isLoggedIn } from '../../utils/auth.js';

export default function PageChatSidebar({
  activeSessionId,
  isOpen,
  onClearSessions,
  onClose,
  onDeleteSession,
  onNewChat,
  onSelectSession,
  sessions,
}) {
  const navigate = useNavigate();

  const user = useMemo(() => getStoredUser(), []);
  const loggedIn = isLoggedIn();

  const handleClearAll = () => {
    if (sessions.length === 0) return;

    const confirmed = window.confirm(
      loggedIn
        ? 'Delete all synced chats from your account? This cannot be undone.'
        : 'Clear all local recent chats? This cannot be undone.'
    );

    if (confirmed) {
      onClearSessions();
    }
  };

  const handleDeleteOne = (sessionId, sessionTitle) => {
    const confirmed = window.confirm(
      `Delete "${sessionTitle}" from recent chats?`
    );

    if (confirmed) {
      onDeleteSession(sessionId);
    }
  };

  const handleLogout = () => {
    const confirmed = window.confirm('Sign out of your account?');
    if (!confirmed) return;

    clearAuth();
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/20 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-50 flex h-full w-64 min-h-0 flex-col overflow-hidden rounded-r-3xl border border-white/50 bg-white/90 p-4 shadow-2xl backdrop-blur-xl transition-all duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:rounded-3xl md:bg-white/40 md:shadow-sm md:backdrop-blur-md
        ${isOpen ? 'md:mr-6 md:w-64 md:translate-x-0 md:p-4 md:opacity-100' : 'md:pointer-events-none md:mr-0 md:w-0 md:translate-x-0 md:border-0 md:p-0 md:opacity-0'}
      `}>

        <div className="mb-6 flex shrink-0 cursor-default items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8d6e63] text-xl text-white shadow-md">
            🍜
          </div>
          <span className="font-serif text-3xl font-black tracking-tight text-[#4e342e] drop-shadow-[0_1px_0_rgba(255,255,255,0.7)] [text-shadow:0_2px_0_rgba(255,255,255,0.55),0_5px_10px_rgba(78,52,46,0.28)]">
            Forkcast
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-full p-2 text-stone-400 transition-colors hover:bg-white/70 hover:text-[#e64a19]"
            aria-label="Hide chat sidebar"
            title="Hide chat sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <button
          onClick={() => { onNewChat(); if (window.innerWidth < 768) onClose(); }}
          className="mb-6 flex shrink-0 items-center gap-3 rounded-2xl bg-[#ffb703] px-4 py-3 font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#ff9f1c] hover:shadow-lg"
        >
          <MessageSquare size={18} />
          <span>New Chat</span>
          <Plus size={18} className="ml-auto" />
        </button>

        <div className="custom-scrollbar -mx-2 min-h-0 flex-1 overflow-y-auto px-2">
          <div className="mb-3 flex items-center gap-2 px-2 text-xs font-bold uppercase tracking-wider text-stone-500">
            <History size={14} />
            <span className="flex-1">Recent Chats</span>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={sessions.length === 0}
              className="rounded-full p-1 text-stone-400 transition-colors hover:bg-white/60 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Clear all chats"
              title="Clear all chats"
            >
              <Trash2 size={13} />
            </button>
          </div>


          <div className="mb-3 rounded-2xl border border-white/60 bg-white/45 px-3 py-2 text-[11px] font-semibold text-stone-500">
            {loggedIn ? 'Synced to your MongoDB account history.' : 'Local only. Login to save chats.'}
          </div>

          <ul className="space-y-1">
            {sessions.map((session) => (
              <li
                key={session.id}
                className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-all duration-200 ${
                  activeSessionId === session.id
                    ? 'bg-white/80 font-semibold text-[#4e342e] shadow-sm'
                    : 'text-stone-500 hover:bg-white/50 hover:text-[#4e342e]'
                }`}
                title={session.title}
              >
                <button
                  type="button"
                  onClick={() => { onSelectSession(session.id); if (window.innerWidth < 768) onClose(); }}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <MessageSquare
                    size={14}
                    className={`shrink-0 ${
                      activeSessionId === session.id
                        ? 'text-[#e64a19]'
                        : 'opacity-40 group-hover:opacity-100'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{session.title}</div>
                    <div className="mt-0.5 text-[10px] text-stone-400">
                      {session.preview ? `${session.preview.slice(0, 34)}${session.preview.length > 34 ? '...' : ''}` : formatChatDateTime(session.updatedAt)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleDeleteOne(session.id, session.title);
                  }}
                  className="rounded-full p-1 text-stone-400 opacity-100 transition-all hover:bg-white/60 hover:text-red-500 md:opacity-0 md:group-hover:opacity-100"
                  aria-label={`Delete ${session.title}`}
                  title="Delete chat"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 shrink-0 space-y-2 border-t border-white/40 pt-4">
          <Link
            to="/"
            className="group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-stone-600 transition-colors hover:bg-white/50 hover:text-[#4e342e]"
          >
            <Home
              size={18}
              className="text-stone-400 transition-colors group-hover:text-[#e64a19]"
            />
            <span className="text-sm font-semibold">Back to Home</span>
          </Link>

          {loggedIn ? (
            <div className="group flex items-center gap-3 rounded-2xl bg-white/30 p-2 transition-colors hover:bg-white/50">
              <img
                src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=User'}
                alt="Avatar"
                className="h-10 w-10 rounded-full border-2 border-white bg-amber-100"
              />
              <span className="flex-1 text-sm font-semibold text-[#4e342e]">
                {user?.username || user?.name || 'User'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full p-1 text-gray-400 transition-colors hover:bg-white/60 hover:text-red-500"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="group flex items-center gap-3 rounded-2xl bg-white/30 p-2 transition-colors hover:bg-white/50"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-amber-100 text-lg">
                🔐
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-[#4e342e]">
                  Sign In
                </div>
                <div className="text-[11px] text-stone-500">
                  Login to save chats
                </div>
              </div>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
