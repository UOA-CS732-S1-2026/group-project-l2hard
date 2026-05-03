import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Clock3,
  Heart,
  History,
  MessageSquareText,
  Sparkles,
  Utensils,
  Wallet,
} from 'lucide-react';
import Navbar from '../component/Navbar';
import { getConversations } from '../services/conversationApi.js';
import { getFavorites } from '../services/favoriteApi.js';
import { getProfile } from '../services/profileApi.js';

const QUICK_ASKS = [
  'Recommend lunch under my usual budget.',
  'Find a drink under $8 near campus.',
  'I want noodles within 10 minutes.',
  'Recommend something warm and filling.',
  'Surprise me with a budget-friendly combo.',
];

const DEFAULT_PROFILE = {
  defaultBudget: 20,
  defaultDistance: 10,
  selectedFoods: ['Noodles', 'Rice', 'Drinks'],
};

const formatDate = (value) => {
  if (!value) return 'Recently';
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

const normalizeFavorite = (item) => {
  const menu = item?.menu || {};
  const restaurant = menu?.restaurant || {};

  return {
    id: item?._id || menu?._id || menu?.name,
    title: menu?.name || 'Saved menu item',
    restaurantName: restaurant?.name || 'Campus food spot',
    price: typeof menu?.price === 'number' ? menu.price : null,
    cuisine: menu?.majorCategory || menu?.category || 'Favorite',
  };
};

const StatCard = ({ icon: Icon, label, value, note }) => (
  <div className="rounded-[1.75rem] border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
      <Icon size={22} />
    </div>
    <p className="text-3xl font-black tracking-tight text-stone-950">{value}</p>
    <p className="mt-1 text-xs font-black uppercase tracking-[0.22em] text-stone-400">{label}</p>
    {note ? <p className="mt-3 text-sm font-semibold leading-5 text-stone-500">{note}</p> : null}
  </div>
);

const InsightCard = ({ title, value, text }) => (
  <div className="rounded-3xl border border-orange-100/80 bg-white/78 p-5 shadow-sm backdrop-blur-xl">
    <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">{title}</p>
    <p className="mt-2 text-2xl font-black text-stone-950">{value}</p>
    <p className="mt-2 text-sm font-semibold leading-6 text-stone-500">{text}</p>
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setIsLoading(true);
        const [conversationResult, favoriteResult, profileResult] = await Promise.allSettled([
          getConversations(),
          getFavorites(),
          getProfile(),
        ]);

        if (!isMounted) return;

        if (conversationResult.status === 'fulfilled') {
          setConversations(Array.isArray(conversationResult.value?.data) ? conversationResult.value.data : []);
        }

        if (favoriteResult.status === 'fulfilled') {
          const items = Array.isArray(favoriteResult.value?.data) ? favoriteResult.value.data : [];
          setFavorites(items.map(normalizeFavorite));
        }

        if (profileResult.status === 'fulfilled' && profileResult.value?.data) {
          const data = profileResult.value.data;
          const profileFoods = [
            ...(Array.isArray(data.favoriteFoodCategories) ? data.favoriteFoodCategories : []),
            ...(Array.isArray(data.preferredCuisine) ? data.preferredCuisine : []),
          ].filter((item, index, array) =>
            item && String(item).toLowerCase() !== 'salad' && array.indexOf(item) === index
          );

          setProfile({
            defaultBudget: data.defaultBudget || DEFAULT_PROFILE.defaultBudget,
            defaultDistance: data.defaultDistance || DEFAULT_PROFILE.defaultDistance,
            selectedFoods: profileFoods.length ? profileFoods : DEFAULT_PROFILE.selectedFoods,
          });
        }

        setError('');
      } catch (loadError) {
        if (!isMounted) return;
        setError(loadError.message || 'Failed to load dashboard data.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const averageFavoritePrice = useMemo(() => {
    const prices = favorites.map((item) => item.price).filter((price) => typeof price === 'number');
    if (!prices.length) return `$${profile.defaultBudget}`;
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    return `$${average.toFixed(2)}`;
  }, [favorites, profile.defaultBudget]);

  const foodMood = useMemo(() => {
    const foods = profile.selectedFoods?.length ? profile.selectedFoods : DEFAULT_PROFILE.selectedFoods;
    return foods.slice(0, 3).join(', ');
  }, [profile.selectedFoods]);

  const handleQuickAsk = (prompt) => {
    navigate('/chat', {
      state: {
        prompt,
        budget: profile.defaultBudget,
        distance: String(profile.defaultDistance),
        cuisine: 'noodles',
      },
    });
  };

  const handleFavoriteAsk = (item) => {
    navigate('/chat', {
      state: {
        prompt: `Recommend something similar to ${item.title}${item.restaurantName ? ` from ${item.restaurantName}` : ''}.`,
        budget: item.price ? Math.max(Math.ceil(item.price * 2), profile.defaultBudget) : profile.defaultBudget,
        distance: String(profile.defaultDistance),
        cuisine: String(item.cuisine || 'food').toLowerCase(),
      },
    });
  };

  const recentConversations = conversations.slice(0, 5);
  const favoritePicks = favorites.slice(0, 4);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img src="/menu-bg.png" className="h-full w-full object-cover opacity-90" alt="background" />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-7xl pb-10">
          <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">Personal Food Hub</p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
                Your Forkcast Dashboard
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                A quick look at your food decisions, saved picks, and AI meal habits around UoA.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/chat')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700"
            >
              <Bot size={18} /> Ask Forkcast
            </button>
          </div>

          {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
          {isLoading ? <p className="mb-4 rounded-2xl bg-white/80 p-4 text-sm font-bold text-stone-600">Loading your food dashboard...</p> : null}

          <div className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={MessageSquareText} label="Total Chats" value={conversations.length} note="Synced from MongoDB history." />
            <StatCard icon={Heart} label="Saved Favorites" value={favorites.length} note="Food picks you saved for later." />
            <StatCard icon={Wallet} label="Average Budget" value={`$${profile.defaultBudget}`} note={`Favorite average: ${averageFavoritePrice}`} />
            <StatCard icon={Clock3} label="Usual Walk" value={`${profile.defaultDistance} min`} note="Default campus walking range." />
          </div>

          <div className="mb-5 grid gap-4 lg:grid-cols-3">
            <InsightCard title="Budget Style" value="Value-focused" text="You usually prefer practical food decisions that keep price and walking time under control." />
            <InsightCard title="Decision Pattern" value="Quick campus meals" text="Your profile looks best matched with fast meals, drinks, and simple options between classes." />
            <InsightCard title="Food Mood" value={foodMood} text="This is a lightweight profile preview based on your saved preferences and recent Forkcast use." />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-[2rem] border border-orange-100/80 bg-[#fff9ed]/92 p-5 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">Recent Decisions</p>
                  <h2 className="mt-1 text-2xl font-black text-stone-950">Continue where you stopped</h2>
                </div>
                <button type="button" onClick={() => navigate('/history')} className="text-sm font-black text-orange-700 hover:text-orange-900">
                  View all
                </button>
              </div>

              <div className="space-y-3">
                {recentConversations.length ? recentConversations.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate('/chat', { state: { conversationId: item.id } })}
                    className="w-full rounded-3xl border border-orange-100 bg-white/78 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                        <History size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-black text-stone-900">{item.title}</p>
                        <p className="mt-1 line-clamp-2 text-sm font-semibold text-stone-500">{item.lastMessage || 'No preview available.'}</p>
                        <p className="mt-2 text-xs font-black uppercase tracking-widest text-stone-400">{formatDate(item.updatedAt || item.createdAt)}</p>
                      </div>
                      <ArrowRight size={18} className="mt-1 text-orange-500" />
                    </div>
                  </button>
                )) : (
                  <div className="rounded-3xl border border-dashed border-orange-200 bg-white/70 p-6 text-center text-sm font-bold text-stone-500">
                    No synced conversations yet. Start a chat and your decisions will appear here.
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-5">
              <section className="rounded-[2rem] border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">Quick Ask</p>
                <h2 className="mt-1 text-2xl font-black text-stone-950">Skip the thinking part</h2>
                <div className="mt-4 grid gap-2">
                  {QUICK_ASKS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleQuickAsk(prompt)}
                      className="rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3 text-left text-sm font-black text-stone-700 transition hover:bg-orange-100"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-[2rem] border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl">
                <div className="mb-4 flex items-center gap-2">
                  <Sparkles size={18} className="text-orange-600" />
                  <h2 className="text-2xl font-black text-stone-950">Preference Snapshot</h2>
                </div>
                <p className="text-sm font-semibold leading-6 text-stone-500">
                  Budget ${profile.defaultBudget}, within {profile.defaultDistance} minutes, usually around {foodMood}.
                </p>
                <button type="button" onClick={() => navigate('/preferences')} className="mt-4 rounded-2xl bg-stone-900 px-4 py-2 text-sm font-black text-white transition hover:bg-stone-700">
                  Edit Preferences
                </button>
              </section>
            </aside>
          </div>

          <section className="mt-5 rounded-[2rem] border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl">
            <div className="mb-4 flex items-center gap-2">
              <Utensils size={19} className="text-orange-600" />
              <h2 className="text-2xl font-black text-stone-950">Favorite Picks</h2>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {favoritePicks.length ? favoritePicks.map((item) => (
                <div key={item.id} className="rounded-3xl border border-orange-100 bg-orange-50/50 p-4">
                  <p className="line-clamp-2 text-base font-black text-stone-900">{item.title}</p>
                  <p className="mt-1 text-sm font-semibold text-stone-500">{item.restaurantName}</p>
                  <p className="mt-2 text-sm font-black text-orange-700">{item.price ? `$${item.price.toFixed(2)}` : 'Saved pick'}</p>
                  <button type="button" onClick={() => handleFavoriteAsk(item)} className="mt-3 rounded-2xl bg-white px-4 py-2 text-xs font-black text-orange-700 shadow-sm transition hover:bg-orange-100">
                    Ask similar
                  </button>
                </div>
              )) : (
                <div className="rounded-3xl border border-dashed border-orange-200 bg-white/70 p-6 text-center text-sm font-bold text-stone-500 md:col-span-2 xl:col-span-4">
                  No favorites yet. Save recommendations from Chat and they will show up here.
                </div>
              )}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
