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
      .then((response) => setStats(response.data || {}))
      .catch((err) => setError(err.message || 'Failed to load dashboard'));
  }, []);

  return (
    <section>
      <h1 className="text-4xl font-black">Admin Dashboard</h1>
      <p className="mt-2 text-sm font-semibold text-stone-500">Manage the food dataset that powers Forkcast recommendations.</p>
      {error ? <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">{error}</p> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {cards.map(([key, label]) => (
          <div key={key} className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm">
            <p className="text-3xl font-black text-orange-600">{stats[key] ?? '-'}</p>
            <p className="mt-2 text-xs font-black uppercase tracking-widest text-stone-400">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
