import { useEffect, useState } from 'react';
import { CheckCircle2, CircleDot, MessageSquareHeart } from 'lucide-react';
import { getAdminFeedback, updateAdminFeedbackStatus } from '../../services/adminApi.js';

export default function AdminFeedback() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = () => getAdminFeedback().then((result) => setItems(result.data || [])).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await updateAdminFeedbackStatus(id, { status });
      await load();
    } catch (err) {
      setError(err.message);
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
        <span className="rounded-full bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-widest text-orange-700">{items.length} records</span>
      </div>
      {error ? <p className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <article key={item._id} className="rounded-2xl border border-orange-100 bg-[#fff9ed]/70 p-4 transition hover:bg-white">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-orange-700">
                  <CircleDot size={13} />
                  {item.type} - {item.rating}/5 - {item.status}
                </p>
                <p className="mt-3 text-sm font-semibold leading-6 text-stone-700">{item.message}</p>
                <p className="mt-2 text-xs font-bold text-stone-400">{item.userId?.email || 'Guest'} - {new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['reviewed', 'resolved', 'ignored'].map((status) => (
                  <button key={status} onClick={() => updateStatus(item._id, status)} className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-3 py-2 text-xs font-black text-orange-700 transition hover:bg-orange-100">
                    <CheckCircle2 size={14} />
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
