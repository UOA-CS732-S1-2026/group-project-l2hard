import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Search,
  Star,
  Utensils,
  Wallet,
  Trash2,
  RefreshCw,
  MapPin,
  Sparkles,
} from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';
import ActionButton from '../component/ui/ActionButton.jsx';
import RecommendationCard from '../component/RecommendationCard.jsx';
import {
  getFavorites,
  removeFavoriteByMenuId,
} from '../services/favoriteApi.js';
import { isLoggedIn } from '../utils/auth.js';
import { useToast } from '../hooks/useToast.js';

const formatWalkingTime = (value) => {
  const rawValue = String(value ?? '').toLowerCase();
  const numeric = Number.parseFloat(rawValue.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return '';

  const minutes = rawValue.includes('km')
    ? Math.round((numeric * 1000) / 100)
    : numeric > 60
      ? Math.round(numeric / 100)
      : Math.round(numeric);
  return `${Math.max(1, minutes)} min walk`;
};

const normalizeFavoriteItem = (item) => {
  const menu = item?.menu || null;
  const restaurant = menu?.restaurant || null;

  const menuName = menu?.name || 'Saved menu item';
  const menuId = menu?._id || null;
  const restaurantName = restaurant?.name || '';
  const distanceFromCampus = restaurant?.location?.distanceFromCampus ?? null;
  const walkingTimeLabel = formatWalkingTime(distanceFromCampus);

  const lowerSource = String(menuName).toLowerCase();
  let cuisine = 'Other';
  if (
    lowerSource.includes('drink') ||
    lowerSource.includes('coffee') ||
    lowerSource.includes('tea') ||
    lowerSource.includes('latte')
  )
    cuisine = 'Drinks';
  else if (lowerSource.includes('pasta')) cuisine = 'Pasta';
  else if (lowerSource.includes('sushi')) cuisine = 'Sushi';
  else if (lowerSource.includes('noodle') || lowerSource.includes('ramen'))
    cuisine = 'Noodles';
  else if (lowerSource.includes('burger')) cuisine = 'Burger';
  else if (lowerSource.includes('pizza')) cuisine = 'Pizza';

  const detailParts = [
    restaurantName ? `Restaurant: ${restaurantName}` : null,
    menu?.price != null ? `Price: $${Number(menu.price).toFixed(2)}` : null,
    menu?.rating != null ? `Rating: ${menu.rating}` : null,
    walkingTimeLabel ? `Walking time: ${walkingTimeLabel}` : null,
  ].filter(Boolean);

  return {
    id: item?._id,
    menuId,
    title: menuName,
    dish: menuName,
    body:
      detailParts.join(' • ') ||
      'A saved favorite ready to reuse in your next AI search.',
    fullReason: restaurantName ? `${menuName} from ${restaurantName}` : menuName,
    reasonTags: [
      menu?.price != null ? `💰 $${Number(menu.price).toFixed(2)}` : null,
      menu?.rating != null ? `⭐ ${menu.rating}` : null,
      cuisine !== 'Other' ? cuisine : null,
    ].filter(Boolean),
    priceInfo:
      menu?.price != null
        ? {
            isCombo: false,
            totalPrice: Number(menu.price),
            displayText: `$${Number(menu.price).toFixed(2)}`,
          }
        : null,
    heroImage: menu?.imageUrl || '',
    heroImageKey: menu?.imageGroupKey || '',
    restaurants: restaurantName
      ? [
          {
            name: restaurantName,
            mapUrl: '#',
            type: 'restaurant',
            distanceLabel: walkingTimeLabel || null,
          },
        ]
      : [],
    restaurantName: restaurantName || 'Campus food spot',
    distanceLabel: walkingTimeLabel,
    cuisine,
    savedAt: item?.savedAt || null,
    rating: menu?.rating ?? null,
    price: menu?.price ?? null,
  };
};

const StatCard = ({ icon: Icon, label, value, accent = 'text-orange-500' }) => (
  <div className="relative overflow-hidden rounded-[2.4rem] rounded-br-[5rem] border border-orange-100/70 bg-[#fffdf8]/86 p-6 shadow-[0_16px_40px_rgba(93,64,55,0.08)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-[0_22px_52px_rgba(93,64,55,0.12)]">
    <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-200/60" />
    <span className="pointer-events-none absolute bottom-0 right-0 h-16 w-24 rounded-tl-full bg-stone-200/70" />
    <div
      className={`relative mb-5 inline-flex h-12 w-12 items-center justify-center rounded-[1.35rem] rounded-br-[2rem] bg-orange-50 ${accent}`}
    >
      <Icon size={21} />
    </div>
    <div className="font-rounded relative text-4xl font-bold leading-none text-stone-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] md:text-5xl">
      {value}
    </div>
    <div className="relative mt-3 text-xs font-black uppercase tracking-[0.22em] text-stone-400">
      {label}
    </div>
  </div>
);

const FilterChip = ({ active, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-full border px-4 py-2 text-sm font-black transition active:scale-95 ${
      active
        ? 'border-orange-200 bg-orange-100 text-orange-800 shadow-sm'
        : 'border-white/80 bg-white/80 text-stone-500 hover:bg-white hover:text-stone-700'
    }`}
  >
    {label}
  </button>
);

const EmptyState = ({ title, description }) => (
  <div className="rounded-[2rem] border border-orange-100/80 bg-white/85 p-10 text-center shadow-md backdrop-blur-xl">
    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500 shadow-sm">
      <Utensils size={28} />
    </div>
    <h2 className="text-3xl font-black tracking-tight text-stone-900">
      {title}
    </h2>
    <p className="mx-auto mt-3 max-w-xl text-sm font-semibold leading-6 text-stone-500">
      {description}
    </p>
  </div>
);

export default function Favorites() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [removingIds, setRemovingIds] = useState([]);
  const { showToast } = useToast();

  const loadFavorites = async () => {
    if (!isLoggedIn()) {
      setFavorites([]);
      setIsLoading(false);
      setErrorMessage('');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage('');
      const result = await getFavorites();
      const items = Array.isArray(result?.data) ? result.data : [];
      setFavorites(items.map(normalizeFavoriteItem));
    } catch (error) {
      console.error('Failed to load favorites:', error);
      setErrorMessage(error.message || 'Failed to load favorites.');
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const filters = useMemo(() => {
    const cuisines = [
      ...new Set(favorites.map((item) => item.cuisine).filter(Boolean)),
    ];
    return ['All', ...cuisines];
  }, [favorites]);

  const visibleFavorites = useMemo(() => {
    return favorites.filter(
      (item) => activeFilter === 'All' || item.cuisine === activeFilter
    );
  }, [favorites, activeFilter]);

  const averageRating = useMemo(() => {
    const ratings = visibleFavorites
      .map((item) => {
        const tag = item.reasonTags.find((entry) => entry.startsWith('⭐'));
        if (!tag) return null;
        const value = Number(tag.replace('⭐', '').trim());
        return Number.isFinite(value) ? value : null;
      })
      .filter((value) => value !== null);

    if (!ratings.length) return '--';

    const avg =
      ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
    return avg.toFixed(1);
  }, [visibleFavorites]);

  const averagePrice = useMemo(() => {
    const prices = visibleFavorites
      .map((item) => item.price)
      .filter((value) => typeof value === 'number');

    if (!prices.length) return '--';

    const avg = prices.reduce((sum, value) => sum + value, 0) / prices.length;
    return `$${avg.toFixed(2)}`;
  }, [visibleFavorites]);

  const handleRemove = async (item) => {
    if (!item?.menuId) {
      showToast('This favorite does not have a valid menu id.', 'error');
      return;
    }

    const confirmed = window.confirm(`Remove "${item.title}" from favorites?`);
    if (!confirmed) return;

    try {
      setRemovingIds((current) => [...current, item.id]);
      await removeFavoriteByMenuId(item.menuId);
      setFavorites((current) => current.filter((fav) => fav.id !== item.id));
      showToast('Removed from favorites.', 'success');
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      showToast(error.message || 'Failed to remove favorite.', 'error');
    } finally {
      setRemovingIds((current) => current.filter((id) => id !== item.id));
    }
  };

  const handleAskAI = (item) => {
    navigate('/chat', {
      state: {
        budget: item.price ? Math.max(Math.ceil(item.price * 2), 15) : 20,
        cuisine: item.cuisine?.toLowerCase() || 'food',
        distance: '10',
        prompt: `Recommend something similar to ${item.title}${item.restaurantName ? ` from ${item.restaurantName}` : ''}.`,
      },
    });
  };

  return (
    <AppShell width="standard">
      <PageHeader
        eyebrow="Your Food Hub"
        title="Favorites"
        description="Keep your favorite dishes close and revisit them quickly when you need a reliable meal choice."
        action={
          <div className="flex flex-wrap gap-3">
            <ActionButton type="button" variant="secondary" onClick={loadFavorites}>
              <RefreshCw size={16} />
              Refresh
            </ActionButton>
            <ActionButton type="button" onClick={() => navigate('/')}>
              <Search size={18} />
              Find More Meals
            </ActionButton>
          </div>
        }
      />
          <div className="mb-6 grid gap-4 lg:grid-cols-3">
            <StatCard
              icon={Heart}
              label="Saved Items"
              value={visibleFavorites.length}
              accent="text-rose-500"
            />
            <StatCard
              icon={Wallet}
              label="Average Price"
              value={averagePrice}
              accent="text-orange-600"
            />
            <StatCard
              icon={Star}
              label="Average Rating"
              value={averageRating}
              accent="text-amber-500"
            />
          </div>

          {filters.length > 1 ? (
            <div className="mb-6 flex flex-wrap gap-2">
              {filters.map((filter) => (
                <FilterChip
                  key={filter}
                  label={filter}
                  active={activeFilter === filter}
                  onClick={() => setActiveFilter(filter)}
                />
              ))}
            </div>
          ) : null}

          {!isLoggedIn() ? (
            <EmptyState
              title="Sign in to view favorites"
              description="Your saved dishes will appear here after login."
            />
          ) : isLoading ? (
            <div className="grid gap-5 xl:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[520px] animate-pulse rounded-[2rem] border border-orange-100/80 bg-white/70 shadow-md"
                />
              ))}
            </div>
          ) : errorMessage ? (
            <div className="rounded-[2rem] border border-red-100 bg-red-50/90 p-8 text-center shadow-md">
              <h2 className="text-2xl font-black text-red-700">
                Could not load favorites
              </h2>
              <p className="mt-3 text-sm font-semibold text-red-600">
                {errorMessage}
              </p>
            </div>
          ) : visibleFavorites.length > 0 ? (
            <div className="grid gap-6 xl:grid-cols-2">
              {visibleFavorites.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[2rem] border border-orange-100/70 bg-white/55 p-3 shadow-sm backdrop-blur-xl"
                >
                  <RecommendationCard
                    id={item.id}
                    dish={item.dish}
                    reasonTags={item.reasonTags}
                    fullReason={item.fullReason}
                    priceInfo={item.priceInfo}
                    heroImage={item.heroImage}
                    heroImageKey={item.heroImageKey}
                    body={item.body}
                    restaurants={item.restaurants}
                    title={item.title}
                    distanceLabel={item.distanceLabel}
                    showDeleteButton
                    onDelete={() => handleRemove(item)}
                  />

                  <div className="mt-4 rounded-2xl bg-white/80 p-4 shadow-sm">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-stone-600">
                      <div className="inline-flex items-center gap-2">
                        <MapPin size={15} className="text-orange-500" />
                        <span>{item.restaurantName}</span>
                      </div>

                      {item.distanceLabel ? (
                        <div className="inline-flex items-center gap-2">
                          <Sparkles size={15} className="text-amber-500" />
                          <span>{item.distanceLabel}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleAskAI(item)}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f8961e] px-4 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#f3722c] active:scale-95"
                      >
                        Ask Forkcast
                      </button>

                      <button
                        type="button"
                        disabled={removingIds.includes(item.id)}
                        onClick={() => handleRemove(item)}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-4 py-3 text-sm font-black text-rose-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 size={16} />
                        {removingIds.includes(item.id) ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No favorites yet"
              description="Use the heart button in chat recommendations to save a dish here."
            />
          )}
    </AppShell>
  );
}
