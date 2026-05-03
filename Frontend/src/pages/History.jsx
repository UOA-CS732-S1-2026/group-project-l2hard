import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  History as HistoryIcon,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Navbar from '../component/Navbar';
import { deleteConversation, getConversations } from '../services/conversationApi.js';

const filters = ['All', 'Chat'];

const formatTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString();
};

export default function History() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [historyItems, setHistoryItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    try {
      setIsLoading(true);
      setError('');
      const response = await getConversations();
      setHistoryItems(response.data || []);
    } catch (loadError) {
      setError(loadError.message || 'Failed to load history.');
      setHistoryItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const visibleHistory = useMemo(
    () => historyItems.filter((item) => activeFilter === 'All' || item.type === activeFilter),
    [activeFilter, historyItems]
  );

  const handleDelete = async (itemId) => {
    try {
      await deleteConversation(itemId);
      setHistoryItems((current) => current.filter((item) => item.id !== itemId));
    } catch (deleteError) {
      setError(deleteError.message || 'Failed to delete history item.');
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img src="/menu-bg.png" className="h-full w-full object-cover opacity-90" alt="background" />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-5xl pb-10">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
                Your Kitchen
              </p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
                History
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                Review past AI food decisions and return to chat when you need another campus meal idea.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-5 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95"
            >
              <MessageCircle size={18} />
              Open Chat
            </button>
          </div>

          {error ? (
            <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-black text-red-600">
              {error}
            </p>
          ) : null}

          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <HistoryIcon className="mb-2 text-orange-600" size={22} />
              <p className="text-2xl font-black text-stone-900">{visibleHistory.length}</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Visible Items</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Search className="mb-2 text-teal-600" size={22} />
              <p className="text-2xl font-black text-stone-900">0</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Manual Searches</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Sparkles className="mb-2 text-amber-500" size={22} />
              <p className="text-2xl font-black text-stone-900">{visibleHistory.length}</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">AI Chats</p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`rounded-full border px-4 py-2 text-sm font-black transition active:scale-95 ${
                  activeFilter === filter
                    ? 'border-orange-200 bg-orange-100 text-orange-800 shadow-sm'
                    : 'border-white/70 bg-white/65 text-stone-500 hover:bg-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="rounded-[1.5rem] border border-orange-100/80 bg-[#fff9ed]/92 p-4 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl md:p-5">
            {isLoading ? (
              <div className="p-8 text-center text-sm font-black text-stone-500">Loading history...</div>
            ) : visibleHistory.length ? (
              <div className="space-y-3">
                {visibleHistory.map((item) => (
                  <article
                    key={item.id}
                    className="grid gap-4 rounded-2xl border border-white/70 bg-white/68 p-4 shadow-sm transition hover:-translate-y-0.5 hover:bg-white md:grid-cols-[1fr_auto] md:items-center"
                  >
                    <div className="flex gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                        <MessageCircle size={22} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-black text-stone-600">
                            {item.type || 'Chat'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-400">
                            <Clock3 size={13} />
                            {formatTime(item.updatedAt || item.createdAt)}
                          </span>
                        </div>
                        <h2 className="mt-2 text-xl font-black text-stone-950">{item.title}</h2>
                        <p className="mt-1 line-clamp-2 text-sm font-semibold leading-6 text-stone-600">{item.detail || 'No preview available.'}</p>
                      </div>
                    </div>

                    <div className="flex gap-2 md:flex-col">
                      <button
                        type="button"
                        onClick={() => navigate('/chat', { state: { conversationId: item.id } })}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-2.5 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95 md:flex-none"
                      >
                        <RotateCcw size={16} />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-stone-100 bg-white/70 px-4 py-2.5 text-sm font-black text-stone-500 transition hover:-translate-y-0.5 hover:text-rose-500 active:scale-95 md:flex-none"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <HistoryIcon className="mx-auto mb-3 text-orange-500" size={34} />
                <h2 className="text-2xl font-black text-stone-900">No saved history yet</h2>
                <p className="mt-2 text-sm font-semibold text-stone-500">
                  Ask Forkcast in chat first. Your logged-in conversations will show here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/chat')}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white/70 px-5 py-3 text-sm font-black text-orange-700 transition hover:-translate-y-0.5 hover:bg-orange-50 active:scale-95"
                >
                  Open Chat
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
