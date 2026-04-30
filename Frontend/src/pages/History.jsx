import { useMemo, useState } from 'react';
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
  Wallet,
} from 'lucide-react';
import Navbar from '../component/Navbar';

const historyItems = [
  {
    id: 'hist-1',
    type: 'Search',
    title: 'Salad under $15',
    detail: 'Within 10 minutes, focused on lighter lunch options.',
    time: 'Today, 12:20 PM',
    budget: 15,
    cuisine: 'salad',
    distance: '10',
  },
  {
    id: 'hist-2',
    type: 'Chat',
    title: 'Best warm meal before evening class',
    detail: 'Compared pasta, noodles, and burger options for filling value.',
    time: 'Yesterday, 5:45 PM',
    budget: 18,
    cuisine: 'noodles',
    distance: '15',
  },
  {
    id: 'hist-3',
    type: 'Search',
    title: 'Drinks under $10',
    detail: 'Quick cafe choices near the library.',
    time: 'Apr 26, 10:05 AM',
    budget: 10,
    cuisine: 'drinks',
    distance: '5',
  },
  {
    id: 'hist-4',
    type: 'Chat',
    title: 'Cheap sushi recommendations',
    detail: 'Asked Forkcast for portable food with good protein.',
    time: 'Apr 24, 1:15 PM',
    budget: 20,
    cuisine: 'sushi',
    distance: '10',
  },
];

const filters = ['All', 'Search', 'Chat'];

export default function History() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [hiddenIds, setHiddenIds] = useState([]);

  const visibleHistory = useMemo(
    () =>
      historyItems.filter(
        (item) =>
          !hiddenIds.includes(item.id) &&
          (activeFilter === 'All' || item.type === activeFilter)
      ),
    [activeFilter, hiddenIds]
  );

  const reuseContext = (item) => ({
    budget: item.budget,
    cuisine: item.cuisine,
    distance: item.distance,
  });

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
                Review past searches and chat decisions, then restart the same food context when the day gets busy.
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

          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <HistoryIcon className="mb-2 text-orange-600" size={22} />
              <p className="text-2xl font-black text-stone-900">{visibleHistory.length}</p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Visible Items</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Search className="mb-2 text-teal-600" size={22} />
              <p className="text-2xl font-black text-stone-900">
                {visibleHistory.filter((item) => item.type === 'Search').length}
              </p>
              <p className="text-xs font-black uppercase tracking-widest text-stone-400">Searches</p>
            </div>
            <div className="rounded-2xl border border-orange-100/80 bg-white/78 p-4 shadow-sm backdrop-blur-xl">
              <Sparkles className="mb-2 text-amber-500" size={22} />
              <p className="text-2xl font-black text-stone-900">
                {visibleHistory.filter((item) => item.type === 'Chat').length}
              </p>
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
            {visibleHistory.length ? (
              <div className="space-y-3">
                {visibleHistory.map((item) => (
                  <article
                    key={item.id}
                    className="grid gap-4 rounded-2xl border border-white/70 bg-white/68 p-4 shadow-sm transition hover:-translate-y-0.5 hover:bg-white md:grid-cols-[1fr_auto] md:items-center"
                  >
                    <div className="flex gap-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          item.type === 'Chat'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-teal-50 text-teal-700'
                        }`}
                      >
                        {item.type === 'Chat' ? <MessageCircle size={22} /> : <Search size={22} />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-black text-stone-600">
                            {item.type}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-400">
                            <Clock3 size={13} />
                            {item.time}
                          </span>
                        </div>
                        <h2 className="mt-2 text-xl font-black text-stone-950">{item.title}</h2>
                        <p className="mt-1 text-sm font-semibold leading-6 text-stone-600">{item.detail}</p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-black text-orange-700">
                            <Wallet size={13} /> ${item.budget}
                          </span>
                          <span className="rounded-full bg-lime-50 px-3 py-1 text-xs font-black text-lime-700">
                            {item.cuisine}
                          </span>
                          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-black text-teal-700">
                            {item.distance} min
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 md:flex-col">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(item.type === 'Chat' ? '/chat' : '/', {
                            state: reuseContext(item),
                          })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-2.5 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95 md:flex-none"
                      >
                        <RotateCcw size={16} />
                        Reuse
                      </button>
                      <button
                        type="button"
                        onClick={() => setHiddenIds((current) => [...current, item.id])}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-stone-100 bg-white/70 px-4 py-2.5 text-sm font-black text-stone-500 transition hover:-translate-y-0.5 hover:text-rose-500 active:scale-95 md:flex-none"
                      >
                        <Trash2 size={16} />
                        Hide
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <HistoryIcon className="mx-auto mb-3 text-orange-500" size={34} />
                <h2 className="text-2xl font-black text-stone-900">No history in this view</h2>
                <p className="mt-2 text-sm font-semibold text-stone-500">
                  Switch filters or start a new search from the homepage.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white/70 px-5 py-3 text-sm font-black text-orange-700 transition hover:-translate-y-0.5 hover:bg-orange-50 active:scale-95"
                >
                  Go Home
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
