import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../component/Navbar';
import QuickDecisionBar from '../component/QuickDecisionBar';
import RecommendationCard from '../component/RecommendationCard';
import { FOOD_CARD_BACKGROUND_SRC } from '../constants/foodCard';
import { getHomepageOffers, getHomepageOptions } from '../services/menuApi';
import { getProfile } from '../services/profileApi.js';
import { addFavoriteByMenuId, getFavorites, removeFavoriteByMenuId } from '../services/favoriteApi.js';
import { isLoggedIn } from '../utils/auth.js';
import { useToast } from '../hooks/useToast.js';
import { getBrowserLocation, isValidLocation, saveBrowserLocation } from '../utils/location';
import {
  buildFavoriteLookup,
  buildFavoriteNameKey,
  getOfferMenuId,
  isOfferFavorited,
} from '../features/favorites/favoriteKeys.js';

const DEFAULT_CATEGORY_OPTIONS = [
  { id: 'noodles', icon: '🍜', label: 'Noodles', count: 0 },
  { id: 'rice', icon: '🍚', label: 'Rice', count: 0 },
  { id: 'drinks', icon: '🧋', label: 'Drinks', count: 0 },
];

const DEFAULT_DISTANCE_OPTIONS = [
  { value: '5', label: 'Within 5 min' },
  { value: '10', label: 'Within 10 min' },
  { value: '15', label: 'Within 15 min' },
  { value: '20', label: 'Within 20 min' },
  { value: '25', label: 'Within 25 min' },
  { value: '30', label: 'Within 30 min' },
];

const HERO_BACKGROUND_FADE_DISTANCE = 420;
const HERO_BACKGROUND_MIN_OPACITY = 0.25;
const HOMEPAGE_SEARCH_STATE_KEY = 'forkcast_homepage_search_state';

const BASE_SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
];

const getPriceSortLabel = (sortMode) => {
  if (sortMode === 'price_low_high') return '$ ↑';
  if (sortMode === 'price_high_low') return '$ ↓';
  return '$ ↕';
};

const getNextPriceSortMode = (sortMode) => {
  if (sortMode === 'price_low_high') return 'price_high_low';
  return 'price_low_high';
};

const getOfferPrice = (offer) => {
  const price = Number(offer?.price);
  return Number.isFinite(price) ? price : Number.POSITIVE_INFINITY;
};

const sortHomepageOffers = (offers, sortMode) => {
  const list = [...offers];


  if (sortMode === 'price_low_high') {
    return list.sort((a, b) => getOfferPrice(a) - getOfferPrice(b));
  }

  if (sortMode === 'price_high_low') {
    return list.sort((a, b) => getOfferPrice(b) - getOfferPrice(a));
  }

  return list;
};

const buildPriceInfo = (offer) => ({
  isCombo: false,
  item1Price: null,
  item2Price: null,
  totalPrice: Number(offer.price),
  displayText: Number.isFinite(Number(offer.price))
    ? `$${Number(offer.price).toFixed(2)}`
    : 'Price unavailable',
});

const buildRestaurants = (offer) => {
  if (!offer.restaurantName || offer.restaurantName === 'Unknown Restaurant') {
    return [];
  }

  return [
    {
      name: offer.restaurantName,
      mapUrl: offer.googleMapsUrl || '#',
      type: 'restaurant',
    },
  ];
};

const normalizeDistanceValue = (rawDistance, fallback = '10') => {
  const allowed = ['5', '10', '15', '20', '25', '30'];
  const numeric = Number(rawDistance);
  const normalizedValue =
    Number.isFinite(numeric) && numeric > 60 ? String(Math.round(numeric / 100)) : String(rawDistance ?? fallback);
  const value = normalizedValue;
  return allowed.includes(value) ? value : fallback;
};

const normalizeDistanceOptions = (options = DEFAULT_DISTANCE_OPTIONS) =>
  options
    .map((option) => {
      const value = normalizeDistanceValue(option.value, '');
      return value ? { value, label: `Within ${value} min` } : null;
    })
    .filter(Boolean);

const readHomepageSearchState = () => {
  if (typeof window === 'undefined') return null;

  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(HOMEPAGE_SEARCH_STATE_KEY) || 'null');
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const writeHomepageSearchState = (state) => {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(HOMEPAGE_SEARCH_STATE_KEY, JSON.stringify(state));
};

const HOMEPAGE_AGENT_STEPS = [
  'Reading your filters',
  'Checking nearby menus',
  'Ranking best matches',
];

const RecommendationSkeletonCard = () => (
  <div
    role="status"
    aria-label="Loading homepage recommendations"
    className="h-96 min-w-[66vw] snap-start overflow-hidden rounded-[28px] border border-orange-100/70 bg-white/75 shadow-sm backdrop-blur-sm sm:min-w-[320px] md:min-w-[340px] lg:min-w-[480px] xl:min-w-[540px]"
  >
    <div className="relative h-44 animate-pulse bg-gradient-to-br from-orange-100 via-amber-50 to-stone-100">
      <div className="absolute left-5 top-5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-orange-600 shadow-sm">
        Ranking matches
      </div>
    </div>
    <div className="space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded-full bg-orange-100" />
          <div className="h-6 w-44 animate-pulse rounded-full bg-stone-200" />
        </div>
        <div className="h-10 w-16 animate-pulse rounded-full bg-orange-100" />
      </div>
      <ol className="grid gap-2 rounded-2xl border border-orange-100/80 bg-orange-50/55 p-2.5" aria-label="Homepage recommendation progress">
        {HOMEPAGE_AGENT_STEPS.map((step, index) => (
          <li
            key={step}
            className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-extrabold ${
              index === HOMEPAGE_AGENT_STEPS.length - 1 ? 'bg-white text-orange-700 shadow-sm' : 'text-stone-500'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                index === HOMEPAGE_AGENT_STEPS.length - 1 ? 'animate-pulse bg-orange-500' : 'bg-emerald-400'
              }`}
              aria-hidden="true"
            />
            {step}
          </li>
        ))}
      </ol>
      <div className="space-y-2">
        <div className="h-3 w-full animate-pulse rounded-full bg-stone-200" />
        <div className="h-3 w-5/6 animate-pulse rounded-full bg-stone-200" />
      </div>
      <div className="flex gap-2">
        <div className="h-8 w-24 animate-pulse rounded-full bg-orange-100" />
        <div className="h-8 w-28 animate-pulse rounded-full bg-stone-200" />
      </div>
    </div>
  </div>
);

export default function Homepage() {
  const location = useLocation();
  const navigate = useNavigate();
  const incomingContext = location.state || null;
  const restoredSearchStateRef = useRef(readHomepageSearchState());
  const restoredSearchState = restoredSearchStateRef.current;

  const [minBudget, setMinBudget] = useState(() => Number(restoredSearchState?.minBudget) || 6);
  const [maxBudget, setMaxBudget] = useState(() => Number(restoredSearchState?.maxBudget) || 15);
  const [category, setCategory] = useState(() => restoredSearchState?.category || 'noodles');
  const [distance, setDistance] = useState(() => restoredSearchState?.distance || '10');
  const [categoryOptions, setCategoryOptions] = useState(DEFAULT_CATEGORY_OPTIONS);
  const [distanceOptions, setDistanceOptions] = useState(DEFAULT_DISTANCE_OPTIONS);
  const [budgetRange, setBudgetRange] = useState({ min: 6, max: 100, defaultMin: 6, defaultMax: 15 });
  const [currentOffers, setCurrentOffers] = useState([]);
  const [offersMeta, setOffersMeta] = useState(null);
  const [sortMode, setSortMode] = useState('recommended');
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [excludedOfferIds, setExcludedOfferIds] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [locationError, setLocationError] = useState('');
  const [isOptionsLoading, setIsOptionsLoading] = useState(true);
  const [isOffersLoading, setIsOffersLoading] = useState(false);
  const [error, setError] = useState('');
  const [favoriteLookup, setFavoriteLookup] = useState(() => buildFavoriteLookup([]));
  const [savingFavoriteIds, setSavingFavoriteIds] = useState([]);
  const { showToast } = useToast();

  const lastAppliedContextRef = useRef('');
  const hasHydratedHomepagePreferencesRef = useRef(false);
  const offerScrollerRef = useRef(null);
  const pageScrollerRef = useRef(null);
  const [heroBackgroundOpacity, setHeroBackgroundOpacity] = useState(1);

  const scrollOffers = (direction) => {
    offerScrollerRef.current?.scrollBy({
      left: direction * Math.min(window.innerWidth * 0.9, 520),
      behavior: 'smooth',
    });
  };

  const clampBudgetValue = (value, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(budgetRange.min, Math.min(budgetRange.max, Math.round(numeric)));
  };

  const handleMinBudgetChange = (value) => {
    const nextMinBudget = clampBudgetValue(value, budgetRange.min);
    setMinBudget(Math.min(nextMinBudget, maxBudget));
  };

  const handleMaxBudgetChange = (value) => {
    const nextMaxBudget = clampBudgetValue(value, budgetRange.defaultMax || 15);
    setMaxBudget(Math.max(nextMaxBudget, minBudget));
  };

  const handleRefreshOffers = () => {
    const visibleIds = currentOffers
      .map((offer) => offer?.menuId || offer?.id)
      .filter(Boolean)
      .map(String);

    setSortMode('recommended');
    setExcludedOfferIds((current) => [...new Set([...current, ...visibleIds])]);
    setRefreshSeed((current) => current + 1);
  };


  const loadSavedMenuIds = async () => {
    if (!isLoggedIn()) {
      setFavoriteLookup(buildFavoriteLookup([]));
      return;
    }

    try {
      const result = await getFavorites();
      setFavoriteLookup(buildFavoriteLookup(Array.isArray(result?.data) ? result.data : []));
    } catch (favoriteError) {
      console.error('Failed to load homepage favorites:', favoriteError);
      setFavoriteLookup(buildFavoriteLookup([]));
    }
  };

  useEffect(() => {
    const scroller = pageScrollerRef.current;
    let animationFrameId = 0;

    const updateHeroBackgroundOpacity = () => {
      const scrollY = scroller?.scrollTop ?? window.scrollY;
      const progress = Math.min(Math.max(scrollY / HERO_BACKGROUND_FADE_DISTANCE, 0), 1);
      const nextOpacity = 1 - progress * (1 - HERO_BACKGROUND_MIN_OPACITY);
      setHeroBackgroundOpacity(nextOpacity);
      animationFrameId = 0;
    };

    const handleScroll = () => {
      if (animationFrameId) return;
      animationFrameId = window.requestAnimationFrame(updateHeroBackgroundOpacity);
    };

    updateHeroBackgroundOpacity();

    if (scroller) {
      scroller.addEventListener('scroll', handleScroll, { passive: true });
    } else {
      window.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);

      if (scroller) {
        scroller.removeEventListener('scroll', handleScroll);
      } else {
        window.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  useEffect(() => {
    loadSavedMenuIds();
  }, []);

  const handleHomepageFavoriteToggle = async (offer) => {
    if (!isLoggedIn()) {
      showToast('Please sign in to save favorites.', 'error');
      navigate('/login');
      return;
    }

    const menuId = offer?.menuId || offer?.id;
    const menuName = offer?.name || '';
    const restaurantName = offer?.restaurantName || '';

    if (!menuId && !menuName) {
      showToast('This recommendation does not have enough data to save.', 'error');
      return;
    }

    const savingKey = String(menuId || menuName);
    const favoriteNameKey = buildFavoriteNameKey({ menuName, restaurantName });
    const alreadySaved = isOfferFavorited(
      { menuId, name: menuName, restaurantName },
      favoriteLookup
    );

    try {
      setSavingFavoriteIds((current) => [...current, savingKey]);

      if (alreadySaved && menuId) {
        await removeFavoriteByMenuId(menuId);
        setFavoriteLookup((current) => ({
          menuIds: new Set([...current.menuIds].filter((id) => id !== String(menuId))),
          nameKeys: new Set([...current.nameKeys].filter((key) => key !== favoriteNameKey)),
        }));
        showToast('Removed from favorites.', 'success');
        return;
      }

      await addFavoriteByMenuId({ menuId, menuName, restaurantName });
      setFavoriteLookup((current) => ({
        menuIds: new Set(menuId ? [...current.menuIds, String(menuId)] : [...current.menuIds]),
        nameKeys: new Set(favoriteNameKey ? [...current.nameKeys, favoriteNameKey] : [...current.nameKeys]),
      }));
      showToast('Added to favorites.', 'success');
    } catch (favoriteError) {
      const message = favoriteError.message || 'Failed to update favorite.';
      if (/already/i.test(message) && menuId) {
        setFavoriteLookup((current) => ({
          menuIds: new Set([...current.menuIds, String(menuId)]),
          nameKeys: new Set(favoriteNameKey ? [...current.nameKeys, favoriteNameKey] : [...current.nameKeys]),
        }));
        showToast('Already saved in favorites.', 'success');
      } else {
        console.error('Failed to update homepage favorite:', favoriteError);
        showToast(message, 'error');
      }
    } finally {
      setSavingFavoriteIds((current) => current.filter((id) => id !== savingKey));
    }
  };

  const requestUserLocation = async () => {
    setLocationStatus('loading');
    setLocationError('');

    const result = await getBrowserLocation();

    if (isValidLocation(result.location)) {
      setUserLocation(result.location);
      saveBrowserLocation(result.location);
      setLocationStatus('ready');
      setLocationError('');
      return;
    }

    setUserLocation(null);
    setLocationStatus('unavailable');
    setLocationError(result.error || 'Location is unavailable. Distance will fall back to campus.');
  };

  useEffect(() => {
    let isMounted = true;

    const loadHomepageOptions = async () => {
      try {
        setIsOptionsLoading(true);
        const [optionsResult, profileResult] = await Promise.allSettled([
          getHomepageOptions({
            minBudget,
            maxBudget,
            distance,
            userLocation,
          }),
          isLoggedIn() ? getProfile() : Promise.resolve(null),
        ]);

        if (optionsResult.status === 'rejected') {
          throw optionsResult.reason;
        }

        const data = optionsResult.value;
        const profile = profileResult.status === 'fulfilled' ? profileResult.value?.data : null;

        if (!isMounted) return;

        const shouldHydrateHomepagePreferences = !hasHydratedHomepagePreferencesRef.current;
        hasHydratedHomepagePreferencesRef.current = true;
        const rawCategoryOptions = data?.categoryOptions?.length
          ? data.categoryOptions
          : data?.cuisineOptions?.length
            ? data.cuisineOptions
            : DEFAULT_CATEGORY_OPTIONS;
        const nextCategoryOptions = rawCategoryOptions;

        setCategoryOptions(nextCategoryOptions);
        setDistanceOptions(normalizeDistanceOptions(data?.distanceOptions?.length ? data.distanceOptions : DEFAULT_DISTANCE_OPTIONS));
        const nextBudgetRange = data?.budget || { min: 6, max: 100, defaultMin: 6, defaultMax: 15 };

        setBudgetRange(nextBudgetRange);

        const profileCategory = nextCategoryOptions.find((option) =>
          [...(profile?.favoriteFoodCategories || []), ...(profile?.preferredCuisine || [])]
            .map(String)
            .includes(option.id)
        )?.id;

        setCategory((currentCategory) => {
          if (shouldHydrateHomepagePreferences) {
            const restoredCategory = restoredSearchState?.category;
            if (restoredCategory && nextCategoryOptions.some((option) => option.id === restoredCategory)) {
              return restoredCategory;
            }

            if (profileCategory) return profileCategory;
          }

          return nextCategoryOptions.some((option) => option.id === currentCategory)
            ? currentCategory
            : nextCategoryOptions[0]?.id || 'noodles';
        });

        if (shouldHydrateHomepagePreferences) {
          const profileMinBudget = Number(profile?.defaultMinBudget);
          const profileMaxBudget = Number(profile?.defaultMaxBudget ?? profile?.defaultBudget);
          const restoredMinBudget = Number(restoredSearchState?.minBudget);
          const restoredMaxBudget = Number(restoredSearchState?.maxBudget);
          const nextMinBudget = Number.isFinite(restoredMinBudget)
            ? restoredMinBudget
            : Number.isFinite(profileMinBudget)
            ? profileMinBudget
            : nextBudgetRange.defaultMin || nextBudgetRange.min || 6;
          const nextMaxBudget = Number.isFinite(restoredMaxBudget)
            ? restoredMaxBudget
            : Number.isFinite(profileMaxBudget)
            ? profileMaxBudget
            : nextBudgetRange.defaultMax || nextBudgetRange.default || 15;
          const safeMinBudget = Math.max(nextBudgetRange.min || 0, Math.min(nextMinBudget, nextBudgetRange.max || 100));
          const safeMaxBudget = Math.max(safeMinBudget, Math.min(nextMaxBudget, nextBudgetRange.max || 100));

          setMinBudget(safeMinBudget);
          setMaxBudget(safeMaxBudget);

          if (restoredSearchState?.distance) {
            setDistance(normalizeDistanceValue(restoredSearchState.distance, '10'));
          } else if (profile?.defaultDistance) {
            setDistance(normalizeDistanceValue(profile.defaultDistance, '10'));
          }
        }
      } catch {
        if (!isMounted) return;
        setError('Recommendations are temporarily unavailable. Please check that the backend server is running, then try again.');
      } finally {
        if (isMounted) setIsOptionsLoading(false);
      }
    };

    loadHomepageOptions();

    return () => {
      isMounted = false;
    };
  }, [distance, maxBudget, minBudget, restoredSearchState, userLocation]);

  useEffect(() => {
    if (isOptionsLoading || !incomingContext) return;

    const contextKey = JSON.stringify(incomingContext);
    if (lastAppliedContextRef.current === contextKey) return;
    lastAppliedContextRef.current = contextKey;

    const nextMinBudget = Number(incomingContext.minBudget);
    const nextMaxBudget = Number(incomingContext.maxBudget ?? incomingContext.budget);
    const nextDistance = normalizeDistanceValue(incomingContext.distance, distance);
    const nextCategory = incomingContext.category || incomingContext.cuisine || category;

    if (Number.isFinite(nextMinBudget)) {
      setMinBudget(nextMinBudget);
    }

    if (Number.isFinite(nextMaxBudget)) {
      setMaxBudget(Math.max(nextMaxBudget, Number.isFinite(nextMinBudget) ? nextMinBudget : minBudget));
    }

    setDistance(nextDistance);

    if (categoryOptions.some((option) => option.id === nextCategory)) {
      setCategory(nextCategory);
    }
  }, [incomingContext, isOptionsLoading, categoryOptions, category, distance, minBudget]);

  useEffect(() => {
    setExcludedOfferIds([]);
    setRefreshSeed(0);
  }, [budgetRange.min, budgetRange.max, category, distance, minBudget, maxBudget, userLocation]);

  useEffect(() => {
    if (isOptionsLoading) return;

    writeHomepageSearchState({
      category,
      distance,
      minBudget,
      maxBudget,
    });
  }, [category, distance, isOptionsLoading, maxBudget, minBudget]);

  useEffect(() => {
    let isMounted = true;

    const loadHomepageOffers = async () => {
      try {
        setIsOffersLoading(true);
        const data = await getHomepageOffers({
          category,
          minBudget,
          maxBudget,
          distance,
          userLocation,
          excludeIds: excludedOfferIds,
          refreshSeed,
        });

        if (!isMounted) return;

        setCurrentOffers(data?.offers || []);
        setOffersMeta(data?.meta || null);
        setError('');
      } catch {
        if (!isMounted) return;
        setCurrentOffers([]);
        setOffersMeta(null);
        setError('Recommendations are temporarily unavailable. Please try again in a moment.');
      } finally {
        if (isMounted) setIsOffersLoading(false);
      }
    };

    if (!isOptionsLoading && category) {
      loadHomepageOffers();
    }

    return () => {
      isMounted = false;
    };
  }, [category, distance, excludedOfferIds, isOptionsLoading, maxBudget, minBudget, refreshSeed, userLocation]);

  const categoryLabel = useMemo(
    () => categoryOptions.find((option) => option.id === category)?.label || category,
    [categoryOptions, category]
  );

  const sortedOffers = useMemo(
    () => sortHomepageOffers(currentOffers, sortMode),
    [currentOffers, sortMode]
  );

  return (
    <div className="fixed inset-0 flex flex-col md:flex-row w-full overflow-hidden bg-[#fdf5e6]">
      <Navbar />

      <main className="flex-1 flex flex-col relative h-full min-w-0 min-h-0 overflow-hidden z-10">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="/menu-bg.png"
            className="absolute inset-0 w-full h-full object-cover object-[center_top] transition-opacity duration-300 ease-out"
            style={{ opacity: heroBackgroundOpacity }}
            alt=""
            aria-hidden="true"
          />
        </div>
        <div ref={pageScrollerRef} className="mobile-scroll-y flex-1 overflow-y-auto p-5 sm:p-8 md:p-12 custom-scrollbar z-10">
          <div className="max-w-6xl mx-auto pb-4">
            <section className="mb-5 rounded-[2rem] border border-white/35 bg-white/38 p-5 shadow-[0_18px_55px_-42px_rgba(120,80,30,0.35)] backdrop-blur-[3px] sm:mb-8 sm:p-6 md:p-8">
              <p className="mb-3 text-[11px] font-black uppercase tracking-[0.22em] text-[#bf4a2a] sm:mb-5 sm:text-xs sm:tracking-[0.28em] md:text-sm">
                Forkcast &middot; UoA Campus
              </p>
              <h1 className="max-w-3xl font-display text-[clamp(3.2rem,14vw,4.7rem)] font-black leading-[0.93] text-[#351207] sm:text-6xl sm:leading-[0.96] md:text-[3.9rem] lg:text-7xl xl:text-8xl">
                <span className="block whitespace-nowrap">Find your</span>
                <span className="block whitespace-nowrap">next meal</span>
                <span className="block whitespace-nowrap italic text-[#c44a28]">in seconds.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-sm font-bold leading-6 text-[#6f3d26] sm:mt-8 sm:text-base sm:leading-8 md:text-xl">
  Budget, food mood, walking time.<br className="hidden sm:block" />
  Real options from real menus, right now.
</p>
              <div className="mt-5 flex flex-wrap items-center gap-4 sm:mt-8 sm:gap-5">
                <button type="button" onClick={() => navigate('/chat')} className="rounded-full bg-[#c44a28] px-7 py-3 text-sm font-black text-white shadow-md transition hover:bg-[#a83c21] sm:px-9 sm:py-4 sm:text-base">
                  Ask Forkcast
                </button>
                <a href="#quick-finder" className="border-b-2 border-[#dd7a33] text-sm font-black text-[#dd7a33] transition hover:text-[#bf4a2a] sm:text-base md:text-lg">
                  Quick decision &rarr;
                </a>
              </div>
            </section>

            <section id="quick-finder" className="mb-6">

              <h3 className="font-script text-3xl md:text-4xl font-black text-[#351207] italic leading-tight mb-8 md:mb-10 [text-shadow:1.8px_0_0_currentColor]">
                "I have <span className="mx-1 inline-block text-orange-600 font-bold">${minBudget}-${maxBudget}</span>
                <br />
                <span className="sm:inline">and want <span className="mx-1 inline-block text-orange-600 font-bold">{categoryLabel}</span>."</span>
              </h3>
            </section>

            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-600">
                <span className="rounded-full border border-orange-100 bg-white/85 px-3 py-1 shadow-sm backdrop-blur-sm">
                  {locationStatus === 'ready'
                    ? '📍 Using your location for distance'
                    : locationStatus === 'loading'
                      ? '📍 Checking your location...'
                      : '📍 Distance falls back to campus'}
                </span>
                {locationStatus !== 'ready' ? (
                  <button
                    type="button"
                    onClick={requestUserLocation}
                    disabled={locationStatus === 'loading'}
                    className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-orange-700 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {locationStatus === 'loading' ? 'Checking...' : 'Use my location'}
                  </button>
                ) : null}
                {locationError ? (
                  <span className="basis-full rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 sm:basis-auto">
                    {locationError}
                  </span>
                ) : null}
              </div>

              <div className="mobile-scroll-x flex max-w-full items-center gap-2 overflow-x-auto rounded-full border border-orange-100/90 bg-white/85 p-1.5 shadow-sm backdrop-blur-sm md:backdrop-blur-md">
                <span className="shrink-0 px-2 text-[11px] font-black uppercase tracking-[0.18em] text-stone-400">
                  Sort
                </span>
                {BASE_SORT_OPTIONS.map((option) => {
                  const isActive = sortMode === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSortMode(option.value)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                        isActive
                          ? 'bg-orange-600 text-white shadow-md shadow-orange-200/80'
                          : 'bg-orange-50/80 text-stone-600 hover:bg-orange-100 hover:text-orange-700'
                      }`}
                      aria-pressed={isActive}
                    >
                      {option.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSortMode((current) => getNextPriceSortMode(current))}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    sortMode === 'price_low_high' || sortMode === 'price_high_low'
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-200/80'
                      : 'bg-orange-50/80 text-stone-600 hover:bg-orange-100 hover:text-orange-700'
                  }`}
                  aria-pressed={sortMode === 'price_low_high' || sortMode === 'price_high_low'}
                  title="Sort by price"
                >
                  {getPriceSortLabel(sortMode)}
                </button>
                <button
                  type="button"
                  onClick={handleRefreshOffers}
                  disabled={isOffersLoading || currentOffers.length === 0}
                  className="shrink-0 rounded-full bg-orange-50/80 px-3.5 py-1.5 text-xs font-black text-orange-700 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Refresh recommendations"
                >
                  Refresh
                </button>
              </div>
            </div>

            {sortedOffers.length > 1 ? (
              <div className="mb-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => scrollOffers(-1)}
                  className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-orange-100 bg-white/90 text-lg font-black text-orange-700 shadow-sm transition hover:bg-orange-50 active:scale-95"
                  aria-label="Scroll recommendations left"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => scrollOffers(1)}
                  className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-orange-100 bg-white/90 text-lg font-black text-orange-700 shadow-sm transition hover:bg-orange-50 active:scale-95"
                  aria-label="Scroll recommendations right"
                >
                  ›
                </button>
              </div>
            ) : null}

            {error ? (
              <div role="alert" className="mb-6 text-orange-700 font-bold p-5 bg-orange-50/90 border border-orange-200 rounded-2xl shadow-sm backdrop-blur-sm">
                {error}
              </div>
            ) : null}
            {offersMeta?.exhausted && !isOffersLoading ? (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm font-bold text-amber-800 shadow-sm backdrop-blur-sm">
                These are the strongest matches for your filters. Try widening the budget, distance, or food type for more variety.
              </div>
            ) : null}

            <div
              ref={offerScrollerRef}
              className="recommendation-scroll relative z-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4 pr-[28vw] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5 sm:pr-[24vw] md:gap-6 md:pr-[20vw] lg:pr-0"
              aria-label="Homepage recommendations"
            >
              {sortedOffers.length > 1 && !isOffersLoading ? (
                <div className="pointer-events-none sticky right-3 top-8 z-20 order-last hidden h-10 shrink-0 items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/95 px-3 text-xs font-black text-orange-700 shadow-md backdrop-blur-sm sm:flex lg:hidden">
                  Swipe
                  <span aria-hidden="true">→</span>
                </div>
              ) : null}
              {isOffersLoading ? (
                <RecommendationSkeletonCard />
              ) : currentOffers.length > 0 ? (
                sortedOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="min-w-[66vw] snap-start sm:min-w-[320px] md:min-w-[340px] lg:min-w-[480px] xl:min-w-[540px]"
                  >
                    <RecommendationCard
                      id={offer.menuId || offer.id}
                      dish={offer.name}
                      title={offer.name}
                      reasonTags={offer.reasonTags || [offer.categoryLabel].filter(Boolean)}
                      fullReason={offer.suggestion}
                      priceInfo={buildPriceInfo(offer)}
                      heroImage={offer.imageUrl || FOOD_CARD_BACKGROUND_SRC}
                      heroImageKey={offer.imageGroupKey || offer.image_group_key}
                      body={offer.suggestion}
                      distanceLabel={offer.distanceLabel || offer.distance}
                      distanceMinutes={offer.distanceMinutes}
                      restaurants={buildRestaurants(offer).map((restaurant) => ({
                        ...restaurant,
                        distanceLabel: offer.distanceLabel || offer.distance,
                        distanceMinutes: offer.distanceMinutes,
                      }))}
                      isFavorite={isOfferFavorited(offer, favoriteLookup)}
                      isSavingFavorite={savingFavoriteIds.includes(String(getOfferMenuId(offer) || offer.name))}
                      onFavoriteToggle={() => handleHomepageFavoriteToggle(offer)}
                      showFeedbackButtons
                      feedbackPage="homepage"
                    />
                  </div>
                ))
              ) : (
                <div className="min-w-full text-orange-700 font-bold p-8 md:p-10 bg-orange-50/90 border border-orange-200 rounded-2xl md:rounded-3xl shadow-sm text-center backdrop-blur-sm transition-all">
                  <span className="text-2xl md:text-3xl block mb-2 md:mb-3">🥺</span>
                  No perfect match yet. Try a higher budget, longer walking time, or another food type.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 w-full p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] sm:p-4 sm:pb-5 md:p-8 bg-[#fff7e7]/70 md:bg-[#fff7e7]/58 backdrop-blur-[2px] md:backdrop-blur-[3px] border-t border-[#d8a062]/28 shadow-sm md:shadow-[0_-18px_48px_-36px_rgba(111,61,38,0.45)] z-50">
          <QuickDecisionBar
            budget={maxBudget}
            setBudget={setMaxBudget}
            minBudget={minBudget}
            setMinBudget={handleMinBudgetChange}
            maxBudget={maxBudget}
            setMaxBudget={handleMaxBudgetChange}
            category={category}
            setCategory={setCategory}
            distance={distance}
            setDistance={setDistance}
            categoryOptions={categoryOptions}
            distanceOptions={distanceOptions}
            budgetMin={budgetRange.min}
            budgetMax={budgetRange.max}
          />
        </div>
      </main>
    </div>
  );
}
