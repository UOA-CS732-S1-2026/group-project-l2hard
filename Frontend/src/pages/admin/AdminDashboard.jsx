import { createElement } from 'react';
import { useEffect, useState } from 'react';
import { AlertCircle, ChefHat, MessageSquareHeart, Soup, Store, TrendingUp } from 'lucide-react';
import { getAdminDashboard } from '../../services/adminApi.js';

const cards = [
  ['restaurantCount', 'Restaurants', Store, 'from-orange-500 to-amber-500'],
  ['menuCount', 'Menus', Soup, 'from-sky-500 to-cyan-400'],
  ['feedbackCount', 'Feedback', MessageSquareHeart, 'from-lime-500 to-emerald-500'],
  ['newFeedbackCount', 'New Feedback', AlertCircle, 'from-rose-500 to-orange-500'],
];

const salesPoints = [42, 49, 45, 58, 54, 63, 57, 68];
const bars = [36, 58, 44, 76, 62, 88, 70];
const menuBars = [
  ['Noodles', 92],
  ['Rice bowls', 74],
  ['Drinks', 68],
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
    <section className="space-y-4">
      {error ? <p className="mb-4 rounded-2xl bg-red-50 p-4 font-bold text-red-600">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([key, label, Icon, gradient]) => (
          <div key={key} className="rounded-3xl border border-orange-100/70 bg-white/76 p-4 text-stone-900 shadow-sm backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/20`}>
                {createElement(Icon, { size: 22, strokeWidth: 2.6 })}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-stone-400">{label}</p>
                <p className="text-3xl font-black">{stats[key] ?? 0}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-600">Campus Demand</p>
              <h2 className="mt-1 text-2xl font-black">Activity Snapshot</h2>
            </div>
            <TrendingUp className="text-orange-500" size={24} />
          </div>
          <div className="relative h-52 rounded-2xl border border-orange-100/70 bg-[#fff9ed]/72 p-4">
            <div className="absolute inset-x-4 top-6 border-t border-dashed border-stone-300/70" />
            <div className="absolute inset-x-4 top-20 border-t border-dashed border-stone-300/70" />
            <div className="absolute inset-x-4 top-34 border-t border-dashed border-stone-300/70" />
            <div className="flex h-full items-end gap-3">
              {salesPoints.map((point, index) => (
                <div key={point + index} className="flex flex-1 flex-col items-center gap-2">
                  <div className="w-full rounded-t-xl bg-gradient-to-t from-cyan-400 to-orange-300 shadow-[0_0_18px_rgba(34,211,238,0.22)]" style={{ height: `${point}%` }} />
                  <span className="text-[10px] font-black text-stone-400">{index + 1}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-orange-200/30 bg-gradient-to-br from-orange-500 to-amber-500 p-5 text-white shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-white/75">Operations Mix</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className="text-5xl font-black">{stats.unavailableMenuCount ?? 0}</p>
              <p className="mt-2 text-sm font-bold text-white/78">Unavailable menus need review</p>
              <p className="mt-5 text-3xl font-black">{stats.newFeedbackCount ?? 0}</p>
              <p className="mt-2 text-sm font-bold text-white/78">New feedback items</p>
            </div>
            <div className="relative h-36 w-36 rounded-full bg-[conic-gradient(#fff_0_62%,rgba(255,255,255,0.34)_62%_83%,rgba(120,53,15,0.45)_83%_100%)] shadow-inner">
              <div className="absolute inset-8 rounded-full bg-orange-500 shadow-inner" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 backdrop-blur-xl">
          <h2 className="text-lg font-black">Hourly Reservations</h2>
          <div className="mt-5 flex h-36 items-end gap-1.5 sm:gap-2">
            {bars.map((height, index) => (
              <div key={height + index} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <div className="w-full rounded-t-2xl bg-gradient-to-t from-orange-500 to-amber-300" style={{ height: `${height}%` }} />
                <span className="whitespace-nowrap text-[9px] font-black text-stone-400 sm:text-[10px]">{index + 4}PM</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 backdrop-blur-xl">
          <h2 className="text-lg font-black">Top Menu Groups</h2>
          <div className="mt-5 grid gap-4">
            {menuBars.map(([label, value]) => (
              <div key={label}>
                <div className="mb-1 flex justify-between text-xs font-black text-stone-500">
                  <span>{label}</span>
                  <span>{value}%</span>
                </div>
                <div className="h-4 rounded-full bg-orange-100">
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
              <ChefHat size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black">Data Health</h2>
              <p className="text-sm font-semibold text-stone-500">Restaurant and menu catalog status</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-orange-50/80 p-3 sm:p-4">
              <p className="text-2xl font-black">{stats.restaurantCount ?? 0}</p>
              <p className="mt-1 break-words text-[10px] font-black uppercase leading-4 tracking-[0.12em] text-stone-400 sm:text-xs sm:tracking-[0.16em]">Restaurants</p>
            </div>
            <div className="min-w-0 rounded-2xl bg-orange-50/80 p-3 sm:p-4">
              <p className="text-2xl font-black">{stats.menuCount ?? 0}</p>
              <p className="mt-1 break-words text-[10px] font-black uppercase leading-4 tracking-[0.12em] text-stone-400 sm:text-xs sm:tracking-[0.16em]">Menus</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
