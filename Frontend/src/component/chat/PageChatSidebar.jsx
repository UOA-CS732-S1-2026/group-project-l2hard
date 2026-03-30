import { Link } from 'react-router-dom';
import { Home, History, LogOut, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { formatChatDateTime } from '../../utils/date.js';

export default function PageChatSidebar({
  activeSessionId,
  onClearSessions,
  onDeleteSession,
  onNewChat,
  onSelectSession,
  sessions,
}) {
  const handleClearAll = () => {
    if (sessions.length === 0) return;

    const confirmed = window.confirm(
      'Clear all recent chats? This cannot be undone.'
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

  return (
    <aside className="mr-6 flex h-full w-64 min-h-0 flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/40 p-4 shadow-sm backdrop-blur-md transition-all">
      <div className="mb-6 flex shrink-0 cursor-default items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8d6e63] text-xl text-white shadow-md">
          🍜
        </div>
        <span className="text-2xl font-bold tracking-tight text-[#4e342e]">
          LOG
        </span>
      </div>

      <button
        onClick={onNewChat}
        className="mb-6 flex shrink-0 items-center gap-3 rounded-2xl bg-[#e64a19] px-4 py-3 font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#d84315] hover:shadow-lg"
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
                onClick={() => onSelectSession(session.id)}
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
                    {formatChatDateTime(session.updatedAt)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleDeleteOne(session.id, session.title);
                }}
                className="rounded-full p-1 text-stone-400 opacity-0 transition-all hover:bg-white/60 hover:text-red-500 group-hover:opacity-100"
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

        <div className="group flex cursor-pointer items-center gap-3 rounded-2xl bg-white/30 p-2 transition-colors hover:bg-white/50">
          <img
            src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex"
            alt="Avatar"
            className="h-10 w-10 rounded-full border-2 border-white bg-amber-100"
          />
          <span className="flex-1 text-sm font-semibold text-[#4e342e]">
            Alex
          </span>
          <LogOut
            size={18}
            className="text-gray-400 transition-colors group-hover:text-red-500"
          />
        </div>
      </div>
    </aside>
  );
}
