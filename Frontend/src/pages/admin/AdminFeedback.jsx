import { useEffect, useState } from 'react';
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
    <section className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-black text-stone-900">Feedback</h2>
      {error ? <p className="mb-3 text-sm font-bold text-red-600">{error}</p> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <article key={item._id} className="rounded-2xl border border-stone-100 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-orange-600">{item.type} · {item.rating}/5 · {item.status}</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-stone-700">{item.message}</p>
                <p className="mt-2 text-xs font-bold text-stone-400">{item.userId?.email || 'Guest'} · {new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                {['reviewed', 'resolved', 'ignored'].map((status) => (
                  <button key={status} onClick={() => updateStatus(item._id, status)} className="rounded-xl bg-orange-50 px-3 py-2 text-xs font-black text-orange-700">{status}</button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
