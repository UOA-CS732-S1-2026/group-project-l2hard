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
import Navbar from '../component/Navbar';
import RecommendationCard from '../component/RecommendationCard.jsx';
import {
  getFavorites,
  removeFavoriteByMenuId,
} from '../services/favoriteApi.js';
import { isLoggedIn } from '../utils/auth.js';

const normalizeFavoriteItem = (item) => {
  const menu = item?.menu || null;
  const restaurant = menu?.restaurant || null;

  const menuName = menu?.name || 'Saved menu item';
  const menuId = menu?._id || null;
  const restaurantName = restaurant?.name || '';
  const distanceFromCampus = restaurant?.location?.distanceFromCampus ?? null;

  const lowerSource = String(menuName).toLowerCase();
  let cuisine = 'Other';
  if (lowerSource.includes('salad')) cuisine = 'Salad';
  else if (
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
    distanceFromCampus != null
      ? `Distance from campus: ${distanceFromCampus}`
      : null,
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
            distanceLabel:
              distanceFromCampus != null
                ? `${distanceFromCampus} from campus`
                : null,
          },
        ]
      : [],
    restaurantName: restaurantName || 'Campus food spot',
    distanceLabel:
      distanceFromCampus != null ? `${distanceFromCampus} from campus` : '',
    cuisine,
    savedAt: item?.savedAt || null,
    rating: menu?.rating ?? null,
    price: menu?.price ?? null,
  };
};

const StatCard = ({ icon: Icon, label, value, accent = 'text-orange-500' }) => (
  <div className="rounded-[1.75rem] border border-orange-100/70 bg-white/80 p-5 shadow-sm backdrop-blur-xl">
    <div
      className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 ${accent}`}
    >
      <Icon size={21} />
    </div>
    <div className="text-4xl font-black tracking-tight text-stone-900">
      {value}
    </div>
    <div className="mt-1 text-xs font-black uppercase tracking-[0.22em] text-stone-400">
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
      alert('This favorite does not have a valid menu id.');
      return;
    }

    const confirmed = window.confirm(`Remove "${item.title}" from favorites?`);
    if (!confirmed) return;

    try {
      setRemovingIds((current) => [...current, item.id]);
      await removeFavoriteByMenuId(item.menuId);
      setFavorites((current) => current.filter((fav) => fav.id !== item.id));
    } catch (error) {
      console.error('Failed to remove favorite:', error);
      alert(error.message || 'Failed to remove favorite.');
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
          <div className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.32em] text-orange-600/80">
                Your Kitchen
              </p>
              <h1 className="font-serif text-5xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.7)]">
                Favorites
              </h1>
              <p className="mt-3 max-w-2xl text-base font-semibold leading-7 text-stone-600">
                Keep your favorite dishes close and revisit them quickly when
                you need a reliable meal choice.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={loadFavorites}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-orange-200 bg-white/90 px-5 py-3 text-sm font-black text-orange-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-50"
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#f9844a] px-6 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95"
              >
                <Search size={18} />
                Find More Meals
              </button>
            </div>
          </div>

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
                        Ask AI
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
        </section>
      </main>
    </div>
  );
}