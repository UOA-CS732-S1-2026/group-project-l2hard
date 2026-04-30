import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Clock3,
  Heart,
  MapPin,
  MessageSquareText,
  Sparkles,
  Utensils,
  Wallet,
} from 'lucide-react';
import Navbar from '../component/Navbar';

const fallbackContext = {
  budget: 15,
  cuisine: 'salad',
  distance: '10',
};

const cuisineCopy = {
  salad: 'Fresh, light, and study-friendly',
  burger: 'Filling comfort food for a busy day',
  sandwich: 'Quick to grab between classes',
  pizza: 'Shareable, warm, and reliable',
  sushi: 'Clean, balanced, and easy to carry',
  pasta: 'Comforting food for a longer break',
  dessert: 'A small treat to reset the day',
  drinks: 'A quick boost before the next class',
  noodles: 'Warm, fast, and satisfying',
};

const recentPicks = [
  { name: 'Chicken Caesar Salad', detail: '$16 · 8 min walk', score: '94%' },
  { name: 'Iced Matcha Latte', detail: '$7 · 5 min walk', score: '89%' },
  { name: 'Tomato Basil Pasta', detail: '$14 · 10 min walk', score: '86%' },
];

const insightCards = [
  {
    icon: Wallet,
    label: 'Budget Fit',
    value: 'Smart',
    text: 'Forkcast keeps suggestions close to your selected spending range.',
    accent: 'bg-orange-50 text-orange-700 border-orange-100',
  },
  {
    icon: Clock3,
    label: 'Time-to-Eat',
    value: 'Fast',
    text: 'Distance and convenience stay visible before you choose.',
    accent: 'bg-teal-50 text-teal-700 border-teal-100',
  },
  {
    icon: Heart,
    label: 'Taste Match',
    value: 'Personal',
    text: 'Preferences help the assistant make better campus food calls.',
    accent: 'bg-rose-50 text-rose-700 border-rose-100',
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const context = { ...fallbackContext, ...(location.state || {}) };
  const cuisineLabel = context.cuisine.charAt(0).toUpperCase() + context.cuisine.slice(1);
  const cuisineDescription = cuisineCopy[context.cuisine] || 'Matched to your current food mood';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img src="/menu-bg.png" className="h-full w-full object-cover opacity-90" alt="background" />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-6xl pb-10">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
                Meal Control Center
              </p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
                Dashboard
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                A quick snapshot of your current food search, recommendation rhythm, and next best action.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/', { state: context })}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-5 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95"
            >
              <Utensils size={18} />
              Refine on Home
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
            <section className="rounded-[1.5rem] border border-orange-100/80 bg-[#fff9ed]/92 p-5 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl md:p-6">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/75 px-3 py-1 text-xs font-black uppercase tracking-widest text-orange-700">
                    <Sparkles size={14} />
                    Today&apos;s Forkcast
                  </div>
                  <h2 className="text-3xl font-black text-stone-950 md:text-4xl">
                    {cuisineLabel} under ${context.budget}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm font-semibold leading-6 text-stone-600">
                    {cuisineDescription}. Keep options within {context.distance} minutes so your meal works around classes.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center md:w-72">
                  <div className="flex h-28 flex-col items-center justify-center rounded-2xl border border-white/70 bg-white/65 p-3 shadow-sm">
                    <Wallet className="mb-2 text-orange-600" size={20} />
                    <p className="min-h-7 text-lg font-black leading-7 text-stone-900">${context.budget}</p>
                    <p className="text-[10px] font-bold uppercase leading-4 tracking-wider text-stone-400">Budget</p>
                  </div>
                  <div className="flex h-28 flex-col items-center justify-center rounded-2xl border border-white/70 bg-white/65 p-3 shadow-sm">
                    <MapPin className="mb-2 text-teal-600" size={20} />
                    <p className="min-h-7 text-lg font-black leading-7 text-stone-900">{context.distance}</p>
                    <p className="text-[10px] font-bold uppercase leading-4 tracking-wider text-stone-400">Minutes</p>
                  </div>
                  <div className="flex h-28 flex-col items-center justify-center rounded-2xl border border-white/70 bg-white/65 p-3 shadow-sm">
                    <Bot className="mb-2 text-lime-700" size={20} />
                    <p className="min-h-7 text-lg font-black leading-7 text-stone-900">AI</p>
                    <p className="text-[10px] font-bold uppercase leading-4 tracking-wider text-stone-400">Mode</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-3">
                {insightCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <article key={card.label} className={`rounded-2xl border p-4 shadow-sm ${card.accent}`}>
                      <Icon size={20} />
                      <p className="mt-3 text-xs font-black uppercase tracking-widest opacity-70">{card.label}</p>
                      <h3 className="mt-1 text-xl font-black">{card.value}</h3>
                      <p className="mt-2 text-xs font-semibold leading-5 opacity-80">{card.text}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-orange-100/80 bg-white/78 p-5 shadow-md backdrop-blur-xl md:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-orange-600">Next Action</p>
                  <h2 className="text-2xl font-black text-stone-900">Ask Forkcast</h2>
                </div>
                <MessageSquareText className="text-orange-600" size={28} />
              </div>
              <p className="text-sm font-semibold leading-6 text-stone-600">
                Send this search context into Chat and let the assistant explain the best picks, tradeoffs, and combo ideas.
              </p>
              <button
                type="button"
                onClick={() => navigate('/chat', { state: context })}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95"
              >
                Continue in Chat
                <ArrowRight size={18} />
              </button>
            </section>
          </div>

          <section className="mt-4 rounded-[1.5rem] border border-orange-100/80 bg-white/80 p-5 shadow-md backdrop-blur-xl md:p-6">
            <div className="mb-4">
              <p className="text-xs font-black uppercase tracking-widest text-orange-600">Recent Matches</p>
              <h2 className="text-2xl font-black text-stone-900">Recommendation History</h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {recentPicks.map((pick) => (
                <article
                  key={pick.name}
                  className="rounded-2xl border border-stone-100 bg-[#fff9ed]/85 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-black text-orange-700">
                      {pick.score} match
                    </span>
                    <Heart size={18} className="text-stone-300" />
                  </div>
                  <h3 className="text-base font-black text-stone-900">{pick.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-stone-500">{pick.detail}</p>
                </article>
              ))}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
