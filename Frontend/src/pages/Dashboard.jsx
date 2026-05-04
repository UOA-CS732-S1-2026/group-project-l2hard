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
  Wallet,
} from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';
import ActionButton from '../component/ui/ActionButton.jsx';
import { getConversations } from '../services/conversationApi.js';
import { getFavorites } from '../services/favoriteApi.js';
import { getProfile } from '../services/profileApi.js';

const QUICK_ASKS = [
  'Lunch under my budget',
  'Drink under $8',
  'Noodles nearby',
  'Warm and filling',
];

const DEFAULT_PROFILE = {
  defaultBudget: 20,
  defaultDistance: 10,
  selectedFoods: ['Noodles', 'Rice', 'Drinks'],
};

const normalizeDistanceMinutes = (value, fallback = DEFAULT_PROFILE.defaultDistance) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback;
  return numeric > 60 ? Math.round(numeric / 100) : numeric;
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

const StatCard = ({ icon: Icon, label, value, emoji }) => (
  <div className="relative overflow-hidden rounded-3xl border border-white/55 bg-gradient-to-br from-[#fffaf1]/88 via-white/78 to-[#ffe9d2]/58 p-5 shadow-[0_18px_45px_-34px_rgba(93,64,55,0.55)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-200/70 hover:shadow-[0_22px_55px_-34px_rgba(93,64,55,0.65)]">
    <span className="pointer-events-none absolute right-5 top-5 z-20 text-4xl drop-shadow-sm" aria-hidden="true">
      {emoji}
    </span>
    <div className="relative z-10 flex items-center gap-4 pr-12">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-[#fff3e6]/80 text-orange-600 shadow-inner">
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-3xl font-black tracking-tight text-stone-950">{value}</p>
        <p className="mt-0.5 text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">{label}</p>
      </div>
    </div>
  </div>
);

const InsightCard = ({ title, value, emoji }) => (
  <div className="relative overflow-hidden rounded-3xl border border-white/55 bg-gradient-to-br from-[#fffaf1]/86 via-white/74 to-[#f9ead8]/62 p-5 shadow-[0_18px_45px_-36px_rgba(93,64,55,0.52)] backdrop-blur-xl">
    <span className="pointer-events-none absolute bottom-5 right-6 z-20 text-4xl drop-shadow-sm" aria-hidden="true">
      {emoji}
    </span>
    <p className="relative z-10 text-[11px] font-black uppercase tracking-[0.24em] text-orange-600/80">{title}</p>
    <p className="relative z-10 mt-2 pr-14 text-2xl font-black text-stone-950">{value}</p>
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
            defaultDistance: normalizeDistanceMinutes(data.defaultDistance),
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

  const recentConversations = conversations.slice(0, 5);
  return (
    <AppShell width="standard" className="dashboard-cause-type">
      <PageHeader
        eyebrow="Food Hub"
        title="Dashboard"
        description="Your saved picks, habits, and quick meal shortcuts."
        action={
          <ActionButton type="button" onClick={() => navigate('/chat')}>
            <Bot size={18} /> Ask Forkcast
          </ActionButton>
        }
      />

          {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
          {isLoading ? <p className="mb-4 rounded-2xl bg-white/80 p-4 text-sm font-bold text-stone-600">Loading your food dashboard...</p> : null}

          <div className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={MessageSquareText} label="Chats" value={conversations.length} emoji="💬" />
            <StatCard icon={Heart} label="Favorites" value={favorites.length} emoji="🍱" />
            <StatCard icon={Wallet} label="Budget" value={`$${profile.defaultBudget}`} emoji="💸" />
            <StatCard icon={Clock3} label="Walk" value={`${profile.defaultDistance} min`} emoji="👟" />
          </div>

          <div className="mb-5 grid gap-4 lg:grid-cols-3">
            <InsightCard title="Budget Style" value="Value-focused" emoji="🥪" />
            <InsightCard title="Decision Pattern" value="Quick campus meals" emoji="⚡" />
            <InsightCard title="Food Mood" value={foodMood} emoji="🍜" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-[2rem] border border-white/55 bg-gradient-to-br from-[#fff8ed]/90 via-white/78 to-[#f6e6d3]/70 p-5 shadow-[0_24px_70px_-38px_rgba(93,64,55,0.62)] backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">Recent</p>
                  <h2 className="mt-1 text-2xl font-black text-stone-950">Pick up again</h2>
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
                    className="w-full rounded-3xl border border-white/65 bg-[#fffdf8]/70 p-4 text-left shadow-[0_14px_35px_-30px_rgba(93,64,55,0.7)] transition hover:-translate-y-0.5 hover:border-orange-200/80 hover:bg-white/86"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-[#fff3e6]/80 text-orange-600">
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
                  <div className="rounded-3xl border border-dashed border-orange-200/75 bg-[#fffdf8]/68 p-6 text-center text-sm font-bold text-stone-500">
                    <span className="mb-2 block text-4xl" aria-hidden="true">🍽️</span>
                    Start a chat and your decisions will appear here.
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-5">
              <section className="rounded-[2rem] border border-white/55 bg-gradient-to-br from-[#fffaf1]/88 via-white/76 to-[#ffe9d2]/58 p-5 shadow-[0_18px_45px_-34px_rgba(93,64,55,0.55)] backdrop-blur-xl">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">Quick Ask</p>
                <h2 className="mt-1 text-2xl font-black text-stone-950">Ask faster</h2>
                <div className="mt-4 grid gap-2">
                  {QUICK_ASKS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleQuickAsk(prompt)}
                      className="flex items-center gap-3 rounded-2xl border border-orange-100/70 bg-[#fff6ea]/72 px-4 py-3 text-left text-sm font-black text-stone-700 shadow-inner transition hover:border-orange-200 hover:bg-[#ffefd9]/86"
                    >
                      <span className="text-xl" aria-hidden="true">
                        {prompt.includes('Lunch') ? '🥙' : prompt.includes('Drink') ? '🥤' : prompt.includes('Noodles') ? '🍜' : '🔥'}
                      </span>
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-[2rem] border border-white/55 bg-gradient-to-br from-[#fffaf1]/88 via-white/76 to-[#f7e8d7]/62 p-5 shadow-[0_18px_45px_-34px_rgba(93,64,55,0.55)] backdrop-blur-xl">
                <div className="mb-4 flex items-center gap-2">
                  <Sparkles size={18} className="text-orange-600" />
                  <h2 className="text-2xl font-black text-stone-950">Preferences</h2>
                </div>
                <p className="text-sm font-semibold leading-6 text-stone-500">
                  ${profile.defaultBudget} · {profile.defaultDistance} min · {foodMood}
                </p>
                <button type="button" onClick={() => navigate('/preferences')} className="mt-4 rounded-2xl bg-stone-900 px-4 py-2 text-sm font-black text-white transition hover:bg-stone-700">
                  Edit Preferences
                </button>
              </section>
            </aside>
          </div>

    </AppShell>
  );
}
