import { useEffect, useState } from 'react';
import { getAdminDashboard } from '../../services/adminApi.js';

const cards = [
  ['restaurantCount', 'Restaurants'],
  ['menuCount', 'Menus'],
  ['feedbackCount', 'Feedback'],
  ['newFeedbackCount', 'New Feedback'],
  ['unavailableMenuCount', 'Unavailable Menus'],
];

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminDashboard()
      .then((result) => setStats(result.data || {}))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      {error ? <p className="mb-4 rounded-2xl bg-red-50 p-4 font-bold text-red-600">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([key, label]) => (
          <div key={key} className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm">
            <p className="text-3xl font-black text-stone-900">{stats[key] ?? 0}</p>
            <p className="mt-2 text-xs font-black uppercase tracking-widest text-stone-400">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
