import { useEffect, useMemo, useState } from 'react';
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
  Flame,
  Salad,
  Coffee,
  Star,
  Minus,
  Plus,
  ChevronDown,
} from 'lucide-react';
import Navbar from '../component/Navbar';
import { getFavorites } from '../services/favoriteApi.js';

const fallbackContext = {
  budget: 15,
  cuisine: 'salad',
  distance: '10',
};

const cuisineOptions = [
  { value: 'salad', label: 'Salad' },
  { value: 'burger', label: 'Burger' },
  { value: 'sandwich', label: 'Sandwich' },
  { value: 'pizza', label: 'Pizza' },
  { value: 'sushi', label: 'Sushi' },
  { value: 'pasta', label: 'Pasta' },
  { value: 'dessert', label: 'Dessert' },
  { value: 'drinks', label: 'Drinks' },
  { value: 'noodles', label: 'Noodles' },
  { value: 'rice', label: 'Rice' },
];

const distanceOptions = [
  { value: '5', label: 'Within 5 min' },
  { value: '10', label: 'Within 10 min' },
  { value: '15', label: 'Within 15 min' },
  { value: '20', label: 'Within 20 min' },
  { value: '25', label: 'Within 25 min' },
  { value: '30', label: 'Within 30 min' },
];

const cuisineCopy = {
  salad: {
    mood: 'Fresh, light, and study-friendly',
    tip: 'A lighter option works well before class or between errands.',
    icon: Salad,
  },
  burger: {
    mood: 'Filling comfort food for a busy day',
    tip: 'A stronger meal fits when you want something satisfying and reliable.',
    icon: Flame,
  },
  sandwich: {
    mood: 'Quick to grab between classes',
    tip: 'Portable choices help when your break is short.',
    icon: Utensils,
  },
  pizza: {
    mood: 'Shareable, warm, and reliable',
    tip: 'A familiar option when convenience matters more than experimenting.',
    icon: Flame,
  },
  sushi: {
    mood: 'Clean, balanced, and easy to carry',
    tip: 'A neat choice when you want something lighter but still filling.',
    icon: Sparkles,
  },
  pasta: {
    mood: 'Comforting food for a longer break',
    tip: 'A good match for lunch or a slower meal window.',
    icon: Utensils,
  },
  dessert: {
    mood: 'A small treat to reset the day',
    tip: 'Perfect for a quick mood boost without overcommitting your budget.',
    icon: Star,
  },
  drinks: {
    mood: 'A quick boost before the next class',
    tip: 'Useful when you want energy or focus more than a full meal.',
    icon: Coffee,
  },
  noodles: {
    mood: 'Warm, fast, and satisfying',
    tip: 'A practical comfort pick when you want something hot and dependable.',
    icon: Flame,
  },
  rice: {
    mood: 'Simple, balanced, and filling',
    tip: 'A good everyday option when you want something reliable and not too heavy.',
    icon: Utensils,
  },
};

const insightCards = [
  {
    icon: Wallet,
    label: 'Budget Fit',
    value: 'Controlled',
    text: 'Your search stays aligned with what you want to spend right now.',
    accent: 'bg-orange-50 text-orange-700 border-orange-100',
  },
  {
    icon: Clock3,
    label: 'Time-to-Eat',
    value: 'Efficient',
    text: 'Walking time keeps results practical for class gaps and short breaks.',
    accent: 'bg-teal-50 text-teal-700 border-teal-100',
  },
  {
    icon: Heart,
    label: 'Preference Match',
    value: 'Personal',
    text: 'Cuisine choice keeps Forkcast focused on your current food mood.',
    accent: 'bg-rose-50 text-rose-700 border-rose-100',
  },
];

const clampBudget = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 15;
  return Math.max(5, Math.min(100, numeric));
};

const buildDashboardPrompt = ({ budget, cuisine, distance }) => {
  const cuisineLabel =
    cuisineOptions.find((item) => item.value === cuisine)?.label || cuisine || 'food';
  const distanceLabel =
    distanceOptions.find((item) => item.value === String(distance))?.label ||
    `Within ${distance} min`;

  return `I have $${budget} and want ${cuisineLabel}. Please recommend something within ${distanceLabel.toLowerCase()}.`;
};

const normalizeText = (value = '') => String(value).trim().toLowerCase();

const inferCuisineFromName = (name = '') => {
  const lower = normalizeText(name);

  if (lower.includes('salad')) return 'salad';
  if (lower.includes('burger')) return 'burger';
  if (lower.includes('sandwich')) return 'sandwich';
  if (lower.includes('pizza')) return 'pizza';
  if (lower.includes('sushi')) return 'sushi';
  if (lower.includes('pasta')) return 'pasta';
  if (
    lower.includes('dessert') ||
    lower.includes('cake') ||
    lower.includes('cookie') ||
    lower.includes('ice cream')
  )
    return 'dessert';
  if (
    lower.includes('drink') ||
    lower.includes('latte') ||
    lower.includes('coffee') ||
    lower.includes('tea') ||
    lower.includes('smoothie') ||
    lower.includes('bubble tea') ||
    lower.includes('juice') ||
    lower.includes('matcha')
  )
    return 'drinks';
  if (lower.includes('noodle') || lower.includes('ramen')) return 'noodles';
  if (lower.includes('rice')) return 'rice';

  return 'other';
};

const parseDistanceMinutes = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  const str = String(value);
  const match = str.match(/(\d+(?:\.\d+)?)\s*min/i);
  if (match) return Number(match[1]);

  return null;
};

const ContextCard = ({
  icon: Icon,
  title,
  subtitle,
  children,
  accentClass = 'bg-white/82',
}) => (
  <div
    className={`rounded-[1.75rem] border border-orange-100/80 p-5 shadow-sm backdrop-blur-xl ${accentClass}`}
  >
    <div className="mb-4 flex items-start gap-3">
      <div className="rounded-2xl bg-white/80 p-3 text-orange-600 shadow-sm">
        <Icon size={20} />
      </div>
      <div>
        <p className="text-lg font-black text-stone-900">{title}</p>
        <p className="mt-1 text-sm font-semibold text-stone-500">{subtitle}</p>
      </div>
    </div>
    {children}
  </div>
);

const normalizeFavoritePick = (item) => {
  const menu = item?.menu || {};
  const restaurant = menu?.restaurant || {};
  const rawDistance = restaurant?.location?.distanceFromCampus ?? null;

  return {
    id: `favorite-${item?._id || menu?._id || menu?.name}`,
    menuId: menu?._id || null,
    menuName: menu?.name || 'Saved menu item',
    restaurantName: restaurant?.name || '',
    price: typeof menu?.price === 'number' ? menu.price : null,
    distanceLabel: rawDistance ? `${rawDistance} from campus` : '',
    distanceMinutes: parseDistanceMinutes(rawDistance),
    score: 'Saved',
    reason:
      restaurant?.name
        ? `Saved favorite from ${restaurant.name}.`
        : 'Saved favorite that matches your current dashboard context.',
    cuisine:
      menu?.majorCategory ||
      menu?.category ||
      inferCuisineFromName(menu?.name || ''),
    rating: menu?.rating ?? null,
  };
};

const filterFavoritesByContext = (favorites, { cuisine, budget, distance }) => {
  const maxBudget = Number(budget);
  const maxDistance = Number(distance);

  return favorites.filter((item) => {
    const cuisineMatch =
      cuisine === 'other'
        ? true
        : normalizeText(item.cuisine) === normalizeText(cuisine);

    const budgetMatch =
      typeof item.price === 'number' && Number.isFinite(item.price)
        ? item.price <= maxBudget
        : true;

    const distanceMatch =
      typeof item.distanceMinutes === 'number' && Number.isFinite(item.distanceMinutes)
        ? item.distanceMinutes <= maxDistance
        : true;

    return cuisineMatch && budgetMatch && distanceMatch;
  });
};

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const baseContext = { ...fallbackContext, ...(location.state || {}) };

  const [budget, setBudget] = useState(clampBudget(baseContext.budget));
  const [distance, setDistance] = useState(String(baseContext.distance || '10'));
  const [cuisine, setCuisine] = useState(String(baseContext.cuisine || 'salad').toLowerCase());

  const [favoritePicks, setFavoritePicks] = useState([]);
  const [isLoadingPicks, setIsLoadingPicks] = useState(true);

  const context = useMemo(
    () => ({
      budget,
      cuisine,
      distance,
      prompt: buildDashboardPrompt({ budget, cuisine, distance }),
    }),
    [budget, cuisine, distance]
  );

  const cuisineMeta =
    cuisineCopy[cuisine] || {
      mood: 'Matched to your current food mood',
      tip: 'Use the controls below to refine this context before continuing.',
      icon: Sparkles,
    };

  const CuisineIcon = cuisineMeta.icon;
  const cuisineLabel =
    cuisineOptions.find((item) => item.value === cuisine)?.label ||
    cuisine.charAt(0).toUpperCase() + cuisine.slice(1);

  const distanceLabel =
    distanceOptions.find((item) => item.value === String(distance))?.label ||
    `Within ${distance} min`;

  useEffect(() => {
    let isMounted = true;

    const loadDashboardFavorites = async () => {
      try {
        setIsLoadingPicks(true);
        const favoritesResult = await getFavorites();

        if (!isMounted) return;

        const rawFavorites = Array.isArray(favoritesResult?.data)
          ? favoritesResult.data.map(normalizeFavoritePick)
          : [];

        const matchingFavorites = filterFavoritesByContext(rawFavorites, {
          cuisine,
          budget,
          distance,
        });

        setFavoritePicks(matchingFavorites);
      } catch (error) {
        console.error('Failed to load dashboard favorites:', error);
        if (!isMounted) return;
        setFavoritePicks([]);
      } finally {
        if (isMounted) setIsLoadingPicks(false);
      }
    };

    loadDashboardFavorites();

    return () => {
      isMounted = false;
    };
  }, [budget, cuisine, distance]);

  const adjustBudget = (delta) => {
    setBudget((current) => clampBudget(current + delta));
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/menu-bg.png"
          className="h-full w-full object-cover opacity-90"
          alt="background"
        />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-7xl pb-10">
          <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
                Meal Control Center
              </p>
              <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
                Dashboard
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                Edit your current food search context here, then continue on Home or send it straight into Chat.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-2xl border border-orange-200 bg-white/80 px-4 py-3 text-sm font-bold text-orange-700 shadow-sm backdrop-blur-sm">
              <Bot size={16} />
              <span>Context-aware control panel</span>
            </div>
          </div>

          <div className="mb-5 grid gap-4 lg:grid-cols-3">
            <ContextCard icon={Wallet} title="Budget" subtitle="Adjust your spend level">
              <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/70 p-3">
                <button
                  type="button"
                  onClick={() => adjustBudget(-5)}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-orange-700 shadow-sm transition hover:-translate-y-0.5"
                >
                  <Minus size={18} />
                </button>

                <div className="text-center">
                  <p className="text-4xl font-black tracking-tight text-stone-900">${budget}</p>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-stone-400">
                    Current Budget
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => adjustBudget(5)}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-orange-700 shadow-sm transition hover:-translate-y-0.5"
                >
                  <Plus size={18} />
                </button>
              </div>
            </ContextCard>

            <ContextCard icon={MapPin} title="Distance" subtitle="Choose your walking range">
              <div className="relative">
                <select
                  value={distance}
                  onChange={(event) => setDistance(event.target.value)}
                  className="w-full appearance-none rounded-2xl border border-orange-100 bg-teal-50/70 px-4 py-4 pr-12 text-base font-black text-stone-900 outline-none transition focus:border-teal-300"
                >
                  {distanceOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-teal-600"
                />
              </div>
            </ContextCard>

            <ContextCard icon={CuisineIcon} title="Cuisine" subtitle="Set your current food mood">
              <div className="relative">
                <select
                  value={cuisine}
                  onChange={(event) => setCuisine(event.target.value)}
                  className="w-full appearance-none rounded-2xl border border-orange-100 bg-lime-50/70 px-4 py-4 pr-12 text-base font-black text-stone-900 outline-none transition focus:border-lime-300"
                >
                  {cuisineOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-lime-700"
                />
              </div>
            </ContextCard>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
            <section className="rounded-[2rem] border border-orange-100/80 bg-[#fff9ed]/92 p-5 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl md:p-6">
              <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="max-w-2xl">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-black uppercase tracking-widest text-orange-700">
                    <Sparkles size={14} />
                    Current Search Context
                  </div>
                  <h2 className="text-3xl font-black text-stone-950 md:text-4xl">
                    {cuisineLabel} under ${budget}
                  </h2>
                  <p className="mt-2 text-sm font-semibold leading-6 text-stone-600">
                    {cuisineMeta.mood}. Right now Forkcast will focus on options within {distanceLabel.toLowerCase()} so your next meal still fits around classes and campus movement.
                  </p>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white/75 p-4 shadow-sm md:w-72">
                  <p className="text-xs font-black uppercase tracking-widest text-stone-400">
                    Recommendation note
                  </p>
                  <p className="mt-2 text-sm font-semibold leading-6 text-stone-600">
                    {cuisineMeta.tip}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {insightCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <article
                      key={card.label}
                      className={`rounded-2xl border p-4 shadow-sm ${card.accent}`}
                    >
                      <Icon size={20} />
                      <p className="mt-3 text-xs font-black uppercase tracking-widest opacity-70">
                        {card.label}
                      </p>
                      <h3 className="mt-1 text-xl font-black">{card.value}</h3>
                      <p className="mt-2 text-xs font-semibold leading-5 opacity-80">
                        {card.text}
                      </p>
                    </article>
                  );
                })}
              </div>

              <div className="mt-5 rounded-3xl border border-orange-100 bg-white/80 p-5 shadow-sm">
                <p className="text-xs font-black uppercase tracking-widest text-orange-600">
                  AI Prompt Preview
                </p>
                <p className="mt-3 text-sm font-semibold leading-6 text-stone-700">
                  {context.prompt}
                </p>
              </div>
            </section>

            <section className="rounded-[2rem] border border-orange-100/80 bg-white/84 p-5 shadow-md backdrop-blur-xl md:p-6">
              <div className="mb-5">
                <p className="text-xs font-black uppercase tracking-widest text-orange-600">
                  Next Actions
                </p>
                <h2 className="text-2xl font-black text-stone-900">
                  Use this context
                </h2>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-stone-100 bg-[#fff9ed]/85 p-4 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                    <Utensils size={18} />
                  </div>
                  <h3 className="text-lg font-black text-stone-900">
                    Apply on Home
                  </h3>
                  <p className="mt-1 text-sm font-semibold leading-6 text-stone-600">
                    Go back to Homepage with your updated budget, distance, and cuisine.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate('/', { state: context })}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-4 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95"
                  >
                    Refine on Home
                    <ArrowRight size={17} />
                  </button>
                </div>

                <div className="rounded-2xl border border-stone-100 bg-[#fff9ed]/85 p-4 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                    <MessageSquareText size={18} />
                  </div>
                  <h3 className="text-lg font-black text-stone-900">
                    Ask AI with This Context
                  </h3>
                  <p className="mt-1 text-sm font-semibold leading-6 text-stone-600">
                    Send this exact search context into Chat and let Forkcast answer immediately.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate('/chat', { state: context })}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95"
                  >
                    Continue in Chat
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            </section>
          </div>

          <section className="mt-5 rounded-[2rem] border border-orange-100/80 bg-white/82 p-5 shadow-md backdrop-blur-xl md:p-6">
            <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-orange-600">
                  Personalized Picks
                </p>
                <h2 className="text-2xl font-black text-stone-900">
                  From Your Favorites
                </h2>
              </div>
              <p className="text-sm font-semibold text-stone-500">
                Showing only saved items that match this dashboard context.
              </p>
            </div>

            {isLoadingPicks ? (
              <div className="grid gap-4 md:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-[220px] animate-pulse rounded-3xl border border-stone-100 bg-[#fff9ed]/85 p-5"
                  />
                ))}
              </div>
            ) : favoritePicks.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-3">
                {favoritePicks.map((pick) => (
                  <article
                    key={pick.id}
                    className="rounded-3xl border border-rose-100 bg-rose-50/45 p-5 shadow-sm"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700">
                        {pick.score}
                      </span>
                      <Heart size={20} className="fill-rose-500 text-rose-500" />
                    </div>

                    <h3 className="text-lg font-black text-stone-900">
                      {pick.menuName}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-stone-500">
                      {[
                        pick.price != null ? `$${Number(pick.price).toFixed(2)}` : null,
                        pick.distanceLabel,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="mt-4 text-sm font-medium leading-6 text-stone-600">
                      {pick.reason}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-stone-100 bg-[#fff9ed]/85 p-8 text-center text-sm font-semibold text-stone-500">
                No saved favorites match this context yet.
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}