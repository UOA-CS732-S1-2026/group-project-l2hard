import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleDot, ClockArrowDown, MessageSquareHeart, SlidersHorizontal } from 'lucide-react';
import { getAdminFeedback, updateAdminFeedbackStatus } from '../../services/adminApi.js';

const STATUS_OPTIONS = ['new', 'reviewed', 'resolved', 'ignored'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'rating_high', label: 'Rating ↓' },
  { value: 'rating_low', label: 'Rating ↑' },
];

const STATUS_STYLES = {
  new: 'border-blue-200 bg-blue-50 text-blue-700',
  reviewed: 'border-amber-200 bg-amber-50 text-amber-700',
  resolved: 'border-lime-200 bg-lime-50 text-lime-700',
  ignored: 'border-stone-200 bg-stone-100 text-stone-600',
};

const sortFeedbackItems = (items, sortMode) => {
  const list = [...items];

  if (sortMode === 'oldest') {
    return list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  if (sortMode === 'rating_high') {
    return list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  }

  if (sortMode === 'rating_low') {
    return list.sort((a, b) => Number(a.rating || 0) - Number(b.rating || 0));
  }

  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export default function AdminFeedback() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortMode, setSortMode] = useState('newest');
  const [updatingId, setUpdatingId] = useState('');

  const load = () =>
    getAdminFeedback()
      .then((result) => {
        setItems(result.data || []);
        setError('');
      })
      .catch((err) => setError(err.message));

  useEffect(() => { load(); }, []);

  const visibleItems = useMemo(() => {
    const filteredItems = statusFilter === 'all'
      ? items
      : items.filter((item) => item.status === statusFilter);

    return sortFeedbackItems(filteredItems, sortMode);
  }, [items, sortMode, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts = { all: items.length };
    STATUS_OPTIONS.forEach((status) => {
      counts[status] = items.filter((item) => item.status === status).length;
    });
    return counts;
  }, [items]);

  const updateStatus = async (id, status) => {
    try {
      setUpdatingId(id);
      setError('');
      const result = await updateAdminFeedbackStatus(id, { status });
      const updatedFeedback = result?.data;

      setItems((currentItems) => currentItems.map((item) => (
        item._id === id ? { ...item, ...(updatedFeedback || {}), status } : item
      )));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <section className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-100 text-lime-700">
            <MessageSquareHeart size={22} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Customer Signals</p>
            <h2 className="text-2xl font-black">Feedback</h2>
          </div>
        </div>
        <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">
          {visibleItems.length} / {items.length} records
        </span>
      </div>

      <div className="mb-5 grid gap-3 rounded-3xl border border-orange-100 bg-[#fff9ed]/70 p-3 sm:p-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="mobile-scroll-x flex max-w-full items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="inline-flex shrink-0 items-center gap-1.5 px-2 text-[11px] font-black uppercase tracking-[0.18em] text-stone-400">
            <SlidersHorizontal size={14} /> Status
          </span>
          {['all', ...STATUS_OPTIONS].map((status) => {
            const isActive = statusFilter === status;
            const style = status === 'all' ? 'border-orange-200 bg-orange-50 text-orange-700' : STATUS_STYLES[status];

            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-black capitalize transition active:scale-95 ${
                  isActive ? `${style} shadow-sm ring-2 ring-orange-100` : 'border-stone-200 bg-white/85 text-stone-600 hover:bg-orange-50 hover:text-orange-700'
                }`}
                aria-pressed={isActive}
              >
                {status} {statusCounts[status] ?? 0}
              </button>
            );
          })}
        </div>

        <div className="mobile-scroll-x flex max-w-full items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-end">
          <span className="inline-flex shrink-0 items-center gap-1.5 px-2 text-[11px] font-black uppercase tracking-[0.18em] text-stone-400">
            <ClockArrowDown size={14} /> Sort
          </span>
          {SORT_OPTIONS.map((option) => {
            const isActive = sortMode === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSortMode(option.value)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-black transition active:scale-95 ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-200/80'
                    : 'bg-white/85 text-stone-600 hover:bg-orange-50 hover:text-orange-700'
                }`}
                aria-pressed={isActive}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {error ? <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}

      <div className="grid gap-3">
        {visibleItems.map((item) => (
          <article key={item._id} className="rounded-2xl border border-orange-100 bg-[#fff9ed]/70 p-4 transition hover:bg-white">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-black uppercase tracking-widest ${STATUS_STYLES[item.status] || STATUS_STYLES.new}`}>
                  <CircleDot size={13} />
                  {item.type} - {item.rating}/5 - {item.status}
                </p>
                <p className="mt-3 text-sm font-semibold leading-6 text-stone-700">{item.message}</p>
                <p className="mt-2 text-xs font-bold text-stone-400">
                  {item.userId?.email || 'Guest'} - {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {['reviewed', 'resolved', 'ignored'].map((status) => {
                  const isActive = item.status === status;
                  const isUpdating = updatingId === item._id;

                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateStatus(item._id, status)}
                      disabled={isUpdating || isActive}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-black capitalize transition active:scale-95 disabled:cursor-not-allowed ${
                        isActive
                          ? `${STATUS_STYLES[status]} opacity-100`
                          : 'border-orange-100 bg-orange-50 text-orange-700 hover:bg-orange-100 disabled:opacity-60'
                      }`}
                      aria-pressed={isActive}
                    >
                      <CheckCircle2 size={14} />
                      {isUpdating ? 'Saving...' : status}
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        ))}

        {!visibleItems.length ? (
          <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/70 px-4 py-8 text-center text-sm font-bold text-orange-700">
            No feedback matches this view.
          </div>
        ) : null}
      </div>
    </section>
  );
}
