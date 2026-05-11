import { createElement } from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChefHat,
  ClipboardList,
  MessageSquareHeart,
  Soup,
  Store,
} from 'lucide-react';
import { getAdminDashboard } from '../../services/adminApi.js';

const cards = [
  ['restaurantCount', 'Restaurants', Store, 'from-orange-500 to-amber-500', '/admin/restaurants'],
  ['menuCount', 'Menus', Soup, 'from-sky-500 to-cyan-400', '/admin/menus'],
  ['feedbackCount', 'Feedback', MessageSquareHeart, 'from-lime-500 to-emerald-500', '/admin/feedback'],
  ['newFeedbackCount', 'New Feedback', AlertCircle, 'from-rose-500 to-orange-500', '/admin/feedback'],
];

const feedbackStatusLabels = [
  ['new', 'New', 'bg-sky-400'],
  ['reviewed', 'Reviewed', 'bg-amber-400'],
  ['resolved', 'Resolved', 'bg-lime-500'],
  ['ignored', 'Ignored', 'bg-stone-400'],
];

const formatDate = (value) => {
  if (!value) return 'No timestamp';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [error, setError] = useState('');

  const reviewItems = [
    ...(stats.recentNewFeedback || []).map((item) => ({
      id: item._id,
      type: 'Feedback',
      title: item.message || 'New feedback',
      detail: `${item.userId?.email || item.userId?.username || 'Guest'} - ${formatDate(item.createdAt)}`,
      to: '/admin/feedback',
      tone: 'lime',
    })),
    ...(stats.unavailableMenus || []).map((item) => ({
      id: item._id,
      type: 'Menu',
      title: item.name || 'Unavailable menu',
      detail: `${item.restaurantId?.name || 'Unknown restaurant'} - ${formatDate(item.updatedAt)}`,
      to: '/admin/menus',
      tone: 'orange',
    })),
  ].slice(0, 5);

  const actionableCount = (stats.newFeedbackCount ?? 0) + (stats.unavailableMenuCount ?? 0);
  const feedbackStatusCounts = stats.feedbackStatusCounts || {};
  const feedbackTotal = stats.feedbackCount ?? 0;
  const topMenuGroups = stats.topMenuGroups || [];
  const unavailablePercent = stats.menuCount ? Math.round(((stats.unavailableMenuCount ?? 0) / stats.menuCount) * 100) : 0;

  useEffect(() => {
    getAdminDashboard()
      .then((result) => setStats(result.data || {}))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section className="space-y-4">
      {error ? <p className="mb-4 rounded-2xl bg-red-50 p-4 font-bold text-red-600">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([key, label, Icon, gradient, to]) => (
          <Link
            key={key}
            to={to}
            aria-label={`Open ${label} management`}
            className="group rounded-3xl border border-orange-100/70 bg-white/76 p-4 text-stone-900 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white focus:outline-none focus:ring-4 focus:ring-orange-200"
          >
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/20 transition group-hover:scale-105`}>
                {createElement(Icon, { size: 22, strokeWidth: 2.6 })}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-stone-400 transition group-hover:text-orange-700">{label}</p>
                <p className="text-3xl font-black">{stats[key] ?? 0}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 shadow-sm backdrop-blur-xl">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-600">Action Center</p>
              <h2 className="mt-1 text-2xl font-black">Review Queue</h2>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <ClipboardList size={24} strokeWidth={2.6} />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[12rem_1fr]">
            <div className="rounded-2xl border border-orange-100 bg-[#fff9ed]/72 p-4">
              <p className="text-5xl font-black text-stone-950">{actionableCount}</p>
              <p className="mt-2 text-sm font-bold leading-6 text-stone-500">Items need admin attention</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                <Link to="/admin/feedback" className="rounded-2xl bg-lime-50 px-3 py-3 text-lime-700 transition hover:bg-lime-100">
                  <p className="text-2xl font-black">{stats.newFeedbackCount ?? 0}</p>
                  <p className="text-[10px] font-black uppercase tracking-wider">Feedback</p>
                </Link>
                <Link to="/admin/menus" className="rounded-2xl bg-orange-50 px-3 py-3 text-orange-700 transition hover:bg-orange-100">
                  <p className="text-2xl font-black">{stats.unavailableMenuCount ?? 0}</p>
                  <p className="text-[10px] font-black uppercase tracking-wider">Menus</p>
                </Link>
              </div>
            </div>

            <div className="grid content-start gap-2">
              {reviewItems.map((item) => (
                <Link
                  key={`${item.type}-${item.id}`}
                  to={item.to}
                  className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-[#fff9ed]/72 px-4 py-3 transition hover:border-orange-200 hover:bg-white"
                >
                  <div className="min-w-0">
                    <p className={`text-[10px] font-black uppercase tracking-[0.18em] ${item.tone === 'lime' ? 'text-lime-700' : 'text-orange-700'}`}>{item.type}</p>
                    <p className="truncate text-sm font-black text-stone-900">{item.title}</p>
                    <p className="truncate text-xs font-bold text-stone-400">{item.detail}</p>
                  </div>
                  <ArrowRight className="shrink-0 text-stone-300 transition group-hover:text-orange-600" size={18} />
                </Link>
              ))}

              {!reviewItems.length ? (
                <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/60 px-4 py-8 text-center">
                  <p className="font-black text-stone-800">All clear</p>
                  <p className="mt-1 text-sm font-bold text-stone-500">No new feedback or unavailable menus need review.</p>
                </div>
              ) : null}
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
            <div
              className="relative h-36 w-36 rounded-full shadow-inner"
              style={{
                background: `conic-gradient(#fff 0 ${100 - unavailablePercent}%, rgba(255,255,255,0.34) ${100 - unavailablePercent}% 100%)`,
              }}
            >
              <div className="absolute inset-8 rounded-full bg-orange-500 shadow-inner" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black">Feedback Status</h2>
              <p className="mt-1 text-xs font-bold text-stone-400">{feedbackTotal} total records</p>
            </div>
            <Link to="/admin/feedback" className="rounded-xl bg-lime-50 px-3 py-2 text-xs font-black text-lime-700 transition hover:bg-lime-100">
              Review
            </Link>
          </div>
          <div className="mt-5 grid gap-3">
            {feedbackStatusLabels.map(([key, label, colorClass]) => {
              const count = feedbackStatusCounts[key] || 0;
              const width = feedbackTotal ? Math.round((count / feedbackTotal) * 100) : 0;

              return (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-xs font-black text-stone-500">
                    <span>{label}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-orange-100">
                    <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-orange-100/70 bg-white/76 p-5 text-stone-900 backdrop-blur-xl">
          <h2 className="text-lg font-black">Top Menu Groups</h2>
          <div className="mt-5 grid gap-4">
            {topMenuGroups.map(({ label, count, percentage }) => (
              <div key={label}>
                <div className="mb-1 flex justify-between text-xs font-black text-stone-500">
                  <span>{label}</span>
                  <span>{count}</span>
                </div>
                <div className="h-4 rounded-full bg-orange-100">
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${percentage}%` }} />
                </div>
              </div>
            ))}

            {!topMenuGroups.length ? (
              <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/70 px-4 py-8 text-center text-sm font-bold text-orange-700">
                No menu groups available.
              </div>
            ) : null}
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
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <Link
              to="/admin/restaurants"
              aria-label="Open restaurant management"
              className="grid min-h-24 min-w-0 content-between gap-3 rounded-2xl bg-orange-50/80 p-4 transition hover:bg-orange-100 focus:outline-none focus:ring-4 focus:ring-orange-200"
            >
              <p className="min-w-0 break-words text-xs font-black uppercase leading-4 tracking-[0.08em] text-stone-400">Restaurants</p>
              <p className="text-3xl font-black leading-none">{stats.restaurantCount ?? 0}</p>
            </Link>
            <Link
              to="/admin/menus"
              aria-label="Open menu management"
              className="grid min-h-24 min-w-0 content-between gap-3 rounded-2xl bg-orange-50/80 p-4 transition hover:bg-orange-100 focus:outline-none focus:ring-4 focus:ring-orange-200"
            >
              <p className="min-w-0 break-words text-xs font-black uppercase leading-4 tracking-[0.08em] text-stone-400">Menus</p>
              <p className="text-3xl font-black leading-none">{stats.menuCount ?? 0}</p>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
