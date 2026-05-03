import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History as HistoryIcon, MessageCircle, Trash2 } from 'lucide-react';
import Navbar from '../component/Navbar';
import { deleteConversation, getConversations } from '../services/conversationApi.js';

const CONVERSATIONS_UPDATED_EVENT = 'forkcast:conversations-updated';
const filters = ['All', 'Chat'];

const formatDate = (value) => {
  if (!value) return 'Unknown time';
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

export default function History() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const visibleHistory = useMemo(
    () => items.filter((item) => activeFilter === 'All' || item.type === activeFilter),
    [activeFilter, items]
  );

  const loadHistory = async () => {
    try {
      setStatus('loading');
      const result = await getConversations();
      setItems(result?.data || []);
      setError('');
      setStatus('ready');
    } catch (loadError) {
      setError(loadError.message || 'Failed to load history.');
      setStatus('error');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleContinue = (id) => {
    navigate('/chat', { state: { conversationId: id } });
  };

  const handleDelete = async (event, id) => {
    event.stopPropagation();

    try {
      await deleteConversation(id);
      setItems((current) => current.filter((item) => item.id !== id));
      window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
    } catch (deleteError) {
      setError(deleteError.message || 'Failed to delete conversation.');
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
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">Your Kitchen</p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 md:text-5xl">History</h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                Review past AI food decisions and continue from previous context.
              </p>
            </div>

            <button type="button" onClick={() => navigate('/chat')} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-5 py-3 text-sm font-black text-white shadow-md transition hover:bg-orange-700">
              <MessageCircle size={18} /> Open Chat
            </button>
          </div>

          <div className="mb-4 rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
            <HistoryIcon className="mb-2 text-orange-600" size={22} />
            <p className="text-2xl font-black text-stone-900">{visibleHistory.length}</p>
            <p className="text-xs font-black uppercase tracking-widest text-stone-400">Visible Items</p>
          </div>

          <div className="mb-5 flex gap-2">
            {filters.map((filter) => (
              <button key={filter} type="button" onClick={() => setActiveFilter(filter)} className={`rounded-full px-4 py-2 text-sm font-black transition ${activeFilter === filter ? 'bg-orange-600 text-white' : 'bg-white/80 text-stone-600'}`}>
                {filter}
              </button>
            ))}
          </div>

          {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
          {status === 'loading' ? <p className="rounded-2xl bg-white/80 p-5 font-bold text-stone-600">Loading history...</p> : null}
          {status !== 'loading' && visibleHistory.length === 0 ? <p className="rounded-2xl bg-white/80 p-5 font-bold text-stone-600">No saved conversations yet.</p> : null}

          <div className="grid gap-3">
            {visibleHistory.map((item) => (
              <article
                key={item.id}
                onClick={() => handleContinue(item.id)}
                className="cursor-pointer rounded-3xl border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white/95"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-orange-700">{item.type}</span>
                    <h2 className="mt-3 text-xl font-black text-stone-900">{item.title}</h2>
                    <p className="mt-1 text-sm font-semibold text-stone-500">{item.lastMessage || 'No preview available.'}</p>
                    <p className="mt-2 text-xs font-black uppercase tracking-widest text-stone-400">{formatDate(item.updatedAt || item.createdAt)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleContinue(item.id);
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 px-4 py-2 text-sm font-black text-white transition hover:bg-orange-700"
                    >
                      <MessageCircle size={16} /> Continue
                    </button>
                    <button type="button" onClick={(event) => handleDelete(event, item.id)} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-2 text-sm font-black text-red-600 transition hover:bg-red-100">
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
