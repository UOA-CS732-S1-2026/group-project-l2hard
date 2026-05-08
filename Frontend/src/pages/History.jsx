import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History as HistoryIcon, MessageCircle, Trash2 } from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';
import ActionButton from '../component/ui/ActionButton.jsx';
import SurfaceCard from '../component/ui/SurfaceCard.jsx';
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

  const loadHistory = useCallback(async () => {
    try {
      const result = await getConversations();
      setItems(result?.data || []);
      setError('');
      setStatus('ready');
    } catch (loadError) {
      setError(loadError.message || 'Failed to load history.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadHistory();
    });
  }, [loadHistory]);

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
    <AppShell width="content">
      <PageHeader
        eyebrow="Your Food Hub"
        title="History"
        description="Review past AI food decisions and continue from previous context."
        action={
          <ActionButton type="button" onClick={() => navigate('/chat')}>
            <MessageCircle size={18} /> Open Chat
          </ActionButton>
        }
      />

      <SurfaceCard className="mb-4">
        <HistoryIcon className="mb-2 text-orange-600" size={22} />
        <p className="text-2xl font-black text-stone-900">{visibleHistory.length}</p>
        <p className="text-xs font-black uppercase tracking-widest text-stone-400">Visible Items</p>
      </SurfaceCard>

      <div className="mb-5 flex gap-2">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`rounded-full px-4 py-2 text-sm font-black transition ${activeFilter === filter ? 'bg-orange-600 text-white' : 'bg-white/80 text-stone-600'}`}
          >
            {filter}
          </button>
        ))}
      </div>

      {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
      {status === 'loading' ? <p className="rounded-2xl bg-white/80 p-5 font-bold text-stone-600">Loading history...</p> : null}
      {status !== 'loading' && visibleHistory.length === 0 ? <p className="rounded-2xl bg-white/80 p-5 font-bold text-stone-600">No saved conversations yet.</p> : null}

      <div className="grid gap-3">
        {visibleHistory.map((item) => (
          <SurfaceCard
            key={item.id}
            as="article"
            onClick={() => handleContinue(item.id)}
            className="cursor-pointer transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white/95"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-orange-700">{item.type}</span>
                <h2 className="mt-3 text-xl font-black text-stone-900">{item.title}</h2>
                <p className="mt-1 text-sm font-semibold text-stone-500">{item.lastMessage || 'No preview available.'}</p>
                <p className="mt-2 text-xs font-black uppercase tracking-widest text-stone-400">{formatDate(item.updatedAt || item.createdAt)}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <ActionButton
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleContinue(item.id);
                  }}
                  className="px-4 py-2"
                >
                  <MessageCircle size={16} /> Continue
                </ActionButton>
                <ActionButton type="button" variant="danger" onClick={(event) => handleDelete(event, item.id)} className="px-4 py-2">
                  <Trash2 size={16} /> Delete
                </ActionButton>
              </div>
            </div>
          </SurfaceCard>
        ))}
      </div>
    </AppShell>
  );
}
