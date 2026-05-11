import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Bot,
  Clock3,
  Compass,
  Heart,
  MapPin,
  PieChart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Utensils,
  Wallet,
} from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';
import ActionButton from '../component/ui/ActionButton.jsx';
import { getConversations } from '../services/conversationApi.js';
import { getFavorites } from '../services/favoriteApi.js';
import { getProfile } from '../services/profileApi.js';
import { normalizeFavoriteItem } from '../features/favorites/normalizeFavoriteItem.js';

const DEFAULT_PROFILE = {
  defaultBudget: 20,
  defaultDistance: 10,
  selectedFoods: ['Noodles', 'Rice', 'Drinks'],
};

const CATEGORY_KEYWORDS = [
  { label: 'Noodles', keywords: ['noodle', 'ramen', 'udon', 'pho', 'vermicelli', 'soba'] },
  { label: 'Rice', keywords: ['rice', 'don', 'bowl', 'bibimbap'] },
  { label: 'Drinks', keywords: ['tea', 'drink', 'latte', 'smoothie', 'coffee', 'milk'] },
  { label: 'Chicken', keywords: ['chicken', 'karaage', 'katsu', 'wing'] },
  { label: 'Burger', keywords: ['burger', 'wrap'] },
  { label: 'Dumplings', keywords: ['dumpling', 'gyoza', 'wonton'] },
  { label: 'Pasta', keywords: ['pasta', 'fettuccine', 'carbonara'] },
];

const normalizeDistanceMinutes = (value, fallback = DEFAULT_PROFILE.defaultDistance) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback;
  return numeric > 60 ? Math.round(numeric / 100) : numeric;
};

const normalizeLabel = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';

  return text
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
};

const formatPrice = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '--';
  return `$${numeric.toFixed(2)}`;
};

const formatRelativeDay = (value) => {
  if (!value) return 'No activity yet';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No activity yet';

  const diffDays = Math.floor((Date.now() - date.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
};

const detectFoodTopic = (value) => {
  const lowerValue = String(value || '').toLowerCase();
  const match = CATEGORY_KEYWORDS.find((category) =>
    category.keywords.some((keyword) => lowerValue.includes(keyword))
  );

  return match?.label || '';
};

const getTopLabel = (values, fallback = '') => {
  const counts = values.reduce((map, value) => {
    const label = normalizeLabel(value);
    if (!label) return map;
    map.set(label, (map.get(label) || 0) + 1);
    return map;
  }, new Map());

  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || fallback;
};

const getBudgetStyle = (budget, averagePrice) => {
  const price = Number.isFinite(averagePrice) ? averagePrice : Number(budget);

  if (price <= 10) return 'Low-cost hunter';
  if (price <= 20) return 'Value-focused';
  if (price <= 35) return 'Flexible spender';
  return 'Treat mode';
};

const getWalkStyle = (minutes) => {
  if (minutes <= 8) return 'Close-campus';
  if (minutes <= 15) return 'Balanced range';
  return 'Explorer range';
};

const MetricCard = ({ icon: Icon, label, value, detail, tone = 'orange' }) => {
  const toneClasses = {
    orange: 'border-orange-100 bg-orange-50 text-orange-600',
    green: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    blue: 'border-sky-100 bg-sky-50 text-sky-700',
    stone: 'border-stone-200 bg-stone-50 text-stone-700',
  };

  return (
    <div className="rounded-2xl border border-white/65 bg-[#fffdf8]/88 p-5 shadow-[0_16px_38px_-32px_rgba(93,64,55,0.56)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-200/80 hover:bg-white/94">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-3xl font-black tracking-tight text-stone-950">{value}</p>
          <p className="mt-1 text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">{label}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${toneClasses[tone] || toneClasses.orange}`}>
          <Icon size={21} />
        </div>
      </div>
      {detail ? <p className="mt-4 truncate text-sm font-semibold text-stone-500">{detail}</p> : null}
    </div>
  );
};

const SectionHeader = ({ eyebrow, title, action }) => (
  <div className="mb-4 flex items-end justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-black text-stone-950">{title}</h2>
    </div>
    {action}
  </div>
);

const ProfileScore = ({ score, label }) => (
  <div className="rounded-2xl border border-white/65 bg-gradient-to-br from-white/94 via-[#fff8ed]/88 to-[#eef8f2]/74 p-6 shadow-[0_24px_70px_-44px_rgba(93,64,55,0.72)] backdrop-blur-xl">
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">Profile Strength</p>
        <h2 className="mt-2 text-3xl font-black leading-tight text-stone-950">{label}</h2>
        <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-stone-600">
          {score >= 80
            ? 'Forkcast has enough signals to personalize meal suggestions tightly.'
            : 'Add more food, budget, distance, and saved-pick signals for sharper recommendations.'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-5">
        <div
          className="grid h-32 w-32 place-items-center rounded-full p-3 shadow-inner"
          style={{ background: `conic-gradient(#ea580c ${score * 3.6}deg, rgba(214, 211, 209, 0.65) 0deg)` }}
        >
          <div className="grid h-full w-full place-items-center rounded-full bg-[#fffdf8]">
            <span className="text-3xl font-black text-stone-950">{score}%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const SignalRow = ({ icon: Icon, label, value, detail }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-orange-100/70 bg-white/78 p-4">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
      <Icon size={18} />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">{label}</p>
      <p className="mt-1 text-base font-black text-stone-900">{value}</p>
      {detail ? <p className="mt-1 text-sm font-semibold leading-5 text-stone-500">{detail}</p> : null}
    </div>
  </div>
);

const TasteChip = ({ label }) => (
  <span className="rounded-full border border-orange-100 bg-white/78 px-3 py-1.5 text-sm font-black text-stone-700">
    {label}
  </span>
);

const ActionTile = ({ icon: Icon, title, detail, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex min-h-24 items-start justify-between gap-4 rounded-2xl border border-white/65 bg-white/84 p-4 text-left shadow-[0_14px_35px_-30px_rgba(93,64,55,0.7)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white"
  >
    <div className="flex min-w-0 gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-base font-black text-stone-900">{title}</p>
        <p className="mt-1 text-sm font-semibold leading-5 text-stone-500">{detail}</p>
      </div>
    </div>
    <ArrowRight className="mt-1 shrink-0 text-orange-500" size={17} />
  </button>
);

const SnapshotStat = ({ icon: Icon, label, value, detail }) => (
  <div className="min-h-32 rounded-2xl border border-orange-100/70 bg-[#fffdf8]/86 p-4">
    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
      <Icon size={18} />
    </div>
    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">{label}</p>
    <p className="mt-2 break-words text-xl font-black leading-tight text-stone-950">{value}</p>
    {detail ? <p className="mt-2 text-sm font-semibold leading-5 text-stone-500">{detail}</p> : null}
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [favoritesLoadError, setFavoritesLoadError] = useState('');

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
          setFavorites(items.map(normalizeFavoriteItem));
          setFavoritesLoadError('');
        } else {
          setFavorites([]);
          setFavoritesLoadError(favoriteResult.reason?.message || 'Could not load favorites.');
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

  const selectedFoodLabels = useMemo(() => {
    const foods = profile.selectedFoods?.length ? profile.selectedFoods : DEFAULT_PROFILE.selectedFoods;
    return foods.map(normalizeLabel).filter(Boolean);
  }, [profile.selectedFoods]);

  const averageFavoritePriceValue = useMemo(() => {
    const prices = favorites
      .map((item) => item.price)
      .filter((price) => typeof price === 'number');

    if (!prices.length) return null;
    return prices.reduce((sum, price) => sum + price, 0) / prices.length;
  }, [favorites]);

  const activeThisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return conversations.filter((item) => {
      const date = new Date(item.updatedAt || item.createdAt);
      return !Number.isNaN(date.getTime()) && date.getTime() >= weekAgo;
    }).length;
  }, [conversations]);

  const latestActivityAt = conversations[0]?.updatedAt || conversations[0]?.createdAt || '';
  const primaryFood = selectedFoodLabels[0] || 'Campus Meal';
  const tasteSummary = selectedFoodLabels.slice(0, 4).join(', ');
  const topFavoriteCategory = getTopLabel(
    favorites.map((item) => item.cuisine).filter((category) => category && category !== 'Other'),
    'No saved category yet'
  );
  const topRestaurant = getTopLabel(
    favorites.map((item) => item.restaurantName).filter((name) => name && name !== 'Campus food spot'),
    'No go-to spot yet'
  );
  const topConversationTopic = getTopLabel(
    conversations
      .map((item) => detectFoodTopic(`${item.title || ''} ${item.lastMessage || ''}`))
      .filter(Boolean),
    primaryFood
  );
  const averageFavoritePrice = averageFavoritePriceValue === null ? '--' : formatPrice(averageFavoritePriceValue);
  const budgetStyle = getBudgetStyle(profile.defaultBudget, averageFavoritePriceValue);
  const walkStyle = getWalkStyle(profile.defaultDistance);
  const hasFavoriteSignals = favorites.length > 0 && !favoritesLoadError;

  const profileSignals = [
    selectedFoodLabels.length > 0,
    Number(profile.defaultBudget) > 0,
    Number(profile.defaultDistance) > 0,
    favorites.length >= 1,
    conversations.length >= 1,
  ];
  const profileScore = Math.round((profileSignals.filter(Boolean).length / profileSignals.length) * 100);
  const profileScoreLabel = profileScore >= 80 ? 'Ready for personalized picks' : 'More signals needed';

  const profileActions = [
    {
      icon: SlidersHorizontal,
      title: 'Tune food preferences',
      detail: `${tasteSummary || primaryFood} with $${profile.defaultBudget} and ${profile.defaultDistance} min range`,
      onClick: () => navigate('/preferences'),
    },
    {
      icon: Heart,
      title: 'Review saved picks',
      detail: `${favorites.length} saved items shaping your taste profile`,
      onClick: () => navigate('/favorites'),
    },
    {
      icon: Bot,
      title: 'Generate a new signal',
      detail: `Ask for ${primaryFood.toLowerCase()} and Forkcast will adapt from your profile`,
      onClick: () =>
        navigate('/chat', {
          state: {
            prompt: `Recommend ${primaryFood.toLowerCase()} under $${profile.defaultBudget} within ${profile.defaultDistance} minutes`,
            budget: profile.defaultBudget,
            distance: String(profile.defaultDistance),
            cuisine: primaryFood.toLowerCase(),
          },
        }),
    },
  ];

  return (
    <AppShell width="standard" className="dashboard-cause-type" fadeBackgroundOnScroll>
      <PageHeader
        eyebrow="Food Profile"
        title="Dashboard"
        description="Your preference signals, saved-pick patterns, and Forkcast usage habits."
        action={
          <ActionButton type="button" onClick={() => navigate('/preferences')}>
            <SlidersHorizontal size={18} /> Edit Profile
          </ActionButton>
        }
      />

      {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p> : null}
      {isLoading ? <p className="mb-4 rounded-2xl bg-white/80 p-4 text-sm font-bold text-stone-600">Loading your food profile...</p> : null}

      <div className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Target} label="Profile Score" value={`${profileScore}%`} detail={profileScoreLabel} tone="green" />
        <MetricCard icon={Heart} label="Saved Picks" value={favorites.length} detail={topFavoriteCategory} />
        <MetricCard icon={Wallet} label="Avg Saved Price" value={averageFavoritePrice} detail={budgetStyle} tone="blue" />
        <MetricCard icon={Clock3} label="Walk Habit" value={`${profile.defaultDistance} min`} detail={walkStyle} tone="stone" />
      </div>

      <div className="mb-7">
        <ProfileScore score={profileScore} label={profileScoreLabel} />
      </div>

      <div className="grid gap-7 xl:grid-cols-[1fr_0.9fr]">
        <section>
          <SectionHeader eyebrow="Profile Signals" title="Taste And Budget" />
          <div className="rounded-2xl border border-white/65 bg-[#fffdf8]/88 p-5 shadow-[0_20px_56px_-40px_rgba(93,64,55,0.65)] backdrop-blur-xl">
            <div className="mb-5 flex flex-wrap gap-2">
              {selectedFoodLabels.slice(0, 8).map((food) => (
                <TasteChip key={food} label={food} />
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <SignalRow
                icon={Utensils}
                label="Taste Pattern"
                value={tasteSummary || primaryFood}
                detail={hasFavoriteSignals ? `Most saved category: ${topFavoriteCategory}` : 'Save favorites to build this signal'}
              />
              <SignalRow icon={Wallet} label="Budget Pattern" value={budgetStyle} detail={`Default budget $${profile.defaultBudget}; saved average ${averageFavoritePrice}`} />
              <SignalRow icon={MapPin} label="Distance Pattern" value={walkStyle} detail={`Usually filters around ${profile.defaultDistance} minutes from campus`} />
              <SignalRow icon={Star} label="Go-To Spot" value={topRestaurant} detail={favorites.length ? 'Based on saved menu items' : 'Save favorites to build this signal'} />
            </div>
          </div>
        </section>

        <section>
          <SectionHeader eyebrow="Usage Habits" title="How You Use Forkcast" />
          <div className="grid gap-3">
            <SignalRow icon={Activity} label="Active This Week" value={`${activeThisWeek} sessions`} detail={`${conversations.length} total AI decision sessions`} />
            <SignalRow icon={PieChart} label="Recent Query Theme" value={topConversationTopic} detail="Derived from recent request text, not shown as a conversation list" />
            <SignalRow icon={BadgeCheck} label="Profile Inputs" value={`${profileSignals.filter(Boolean).length} of ${profileSignals.length} signals`} detail="Preferences, budget, distance, saved picks, and AI usage" />
            <SignalRow icon={Compass} label="Last Activity" value={formatRelativeDay(latestActivityAt)} detail="Use the History page when you need the full conversation archive" />
          </div>
        </section>
      </div>

      <div className="mt-7 grid gap-7 xl:grid-cols-[0.9fr_1fr]">
        <section>
          <SectionHeader eyebrow="Saved Pattern" title="Favorites Snapshot" />
          <div className="rounded-2xl border border-white/65 bg-white/84 p-5 shadow-[0_18px_48px_-38px_rgba(93,64,55,0.62)] backdrop-blur-xl">
            {favoritesLoadError ? (
              <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{favoritesLoadError}</p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <SnapshotStat
                icon={Utensils}
                label="Top Saved Category"
                value={favoritesLoadError ? '--' : topFavoriteCategory}
                detail="Most common category among saved items"
              />
              <SnapshotStat
                icon={Star}
                label="Most Saved Restaurant"
                value={favoritesLoadError ? '--' : topRestaurant}
                detail="Restaurant appearing most in favorites"
              />
              <SnapshotStat
                icon={Wallet}
                label="Average Saved Price"
                value={favoritesLoadError ? '--' : averageFavoritePrice}
                detail="Mean price across saved menu items"
              />
            </div>
          </div>
        </section>

        <section>
          <SectionHeader eyebrow="Profile Actions" title="Keep It Accurate" />
          <div className="grid gap-3 md:grid-cols-3">
            {profileActions.map((item) => (
              <ActionTile
                key={item.title}
                icon={item.icon}
                title={item.title}
                detail={item.detail}
                onClick={item.onClick}
              />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
