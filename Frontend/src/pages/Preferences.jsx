import {
  Edit3,
  RotateCcw,
  Save,
  Utensils,
  Loader2,
  Check,
  Flame,
  Leaf,
  MapPin,
  Wallet,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import AppShell from '../component/layout/AppShell.jsx';
import PageHeader from '../component/layout/PageHeader.jsx';
import { getProfile, updateProfile } from '../services/profileApi.js';

const FOOD_OPTIONS = [
  { id: 'sushi', label: 'Sushi', emoji: '🍣' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
  { id: 'burger', label: 'Burger', emoji: '🍔' },
  { id: 'noodles', label: 'Noodles', emoji: '🍜' },
  { id: 'drinks', label: 'Drinks', emoji: '🧋' },
  { id: 'rice', label: 'Rice', emoji: '🍚' },
];

const TASTE_OPTIONS = [
  { id: 'spicy', label: 'Spicy', Icon: Flame, detail: 'Hot, chilli, Sichuan, or peppery picks' },
  { id: 'sweet', label: 'Sweet', Icon: Sparkles, detail: 'Dessert-like drinks, teas, and treats' },
  { id: 'vegetarian', label: 'Vegetarian', Icon: Leaf, detail: 'Vegetable, tofu, vegan, or no-meat options' },
  { id: 'light', label: 'Light', Icon: Leaf, detail: 'Fresh, less heavy meals' },
  { id: 'filling', label: 'Filling', Icon: Utensils, detail: 'Rice, noodles, bowls, and bigger meals' },
];

const DEFAULT_FOODS = ['burger', 'noodles', 'drinks'];
const DEFAULT_TASTE_PREFERENCES = ['vegetarian'];
const DEFAULT_MIN_BUDGET = 6;
const DEFAULT_MAX_BUDGET = 20;
const DEFAULT_WALKING_TIME_MINUTES = 10;
const WALKING_TIME_OPTIONS = [5, 10, 15, 30];

const normalizeBudgetValue = (value, fallback) => {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, Math.min(100, Math.round(numeric)));
};


const normalizeDistanceMinutes = (value) => {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) return DEFAULT_WALKING_TIME_MINUTES;

  // Backward-compatible support for older metre values saved by the previous UI.
  const minutes = numeric > 60 ? Math.round(numeric / 100) : Math.round(numeric);
  return Math.max(5, Math.min(30, minutes));
};

export default function Preferences() {
  const [selectedFoods, setSelectedFoods] = useState(DEFAULT_FOODS);
  const [selectedTastePreferences, setSelectedTastePreferences] = useState(DEFAULT_TASTE_PREFERENCES);
  const [minBudget, setMinBudget] = useState(DEFAULT_MIN_BUDGET);
  const [maxBudget, setMaxBudget] = useState(DEFAULT_MAX_BUDGET);
  const [distance, setDistance] = useState(DEFAULT_WALKING_TIME_MINUTES);
  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const budgetSummary = useMemo(() => `$${minBudget} - $${maxBudget}`, [maxBudget, minBudget]);

  const selectedFoodObjects = useMemo(() => {
    return FOOD_OPTIONS.filter((food) => selectedFoods.includes(food.id));
  }, [selectedFoods]);

  const selectedTasteObjects = useMemo(() => {
    return TASTE_OPTIONS.filter((taste) => selectedTastePreferences.includes(taste.id));
  }, [selectedTastePreferences]);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        setIsLoadingProfile(true);
        const result = await getProfile();
        const profile = result?.data;

        if (!isMounted || !profile) return;

        const cuisinesFromProfile = Array.isArray(profile.preferredCuisine)
          ? profile.preferredCuisine
          : [];

        const categoriesFromProfile = Array.isArray(profile.favoriteFoodCategories)
          ? profile.favoriteFoodCategories
          : [];

        const mergedFoods = [...new Set([...categoriesFromProfile, ...cuisinesFromProfile])]
          .filter(Boolean);

        if (mergedFoods.length > 0) {
          setSelectedFoods(mergedFoods);
        }

        if (Array.isArray(profile.preferredModifiers) && profile.preferredModifiers.length > 0) {
          setSelectedTastePreferences(profile.preferredModifiers);
        }

        const profileMinBudget = profile.defaultMinBudget;
        const profileMaxBudget = profile.defaultMaxBudget ?? profile.defaultBudget;
        const nextMinBudget = normalizeBudgetValue(profileMinBudget, DEFAULT_MIN_BUDGET);
        const nextMaxBudget = normalizeBudgetValue(profileMaxBudget, DEFAULT_MAX_BUDGET);

        if (profileMinBudget !== undefined && profileMinBudget !== null) {
          setMinBudget(nextMinBudget);
        }

        if (profileMaxBudget !== undefined && profileMaxBudget !== null) {
          setMaxBudget(Math.max(nextMaxBudget, nextMinBudget));
        }

        if (profile.defaultDistance !== undefined && profile.defaultDistance !== null) {
          setDistance(normalizeDistanceMinutes(profile.defaultDistance));
        }

        setStatusMessage('Preferences loaded successfully.');
      } catch (error) {
        if (!isMounted) return;
        console.error('Failed to load profile:', error);
        setStatusMessage(error.message || 'Failed to load preferences.');
      } finally {
        if (isMounted) setIsLoadingProfile(false);
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const toggleFood = (foodId) => {
    if (!isEditing) {
      setStatusMessage('Click "Edit Preferences" first before changing food options.');
      return;
    }

    setSelectedFoods((current) => {
      if (current.includes(foodId)) {
        const next = current.filter((id) => id !== foodId);
        return next.length > 0 ? next : current;
      }
      return [...current, foodId];
    });

    setStatusMessage('');
  };

  const toggleTastePreference = (tasteId) => {
    if (!isEditing) {
      setStatusMessage('Click "Edit Preferences" first before changing taste preferences.');
      return;
    }

    setSelectedTastePreferences((current) => {
      if (current.includes(tasteId)) {
        return current.filter((id) => id !== tasteId);
      }
      return [...current, tasteId];
    });

    setStatusMessage('');
  };

  const handleDistanceChange = (value) => {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      setDistance(0);
      return;
    }

    const safeValue = Math.max(5, Math.min(30, Math.round(numberValue)));
    setDistance(safeValue);
  };

  const handleMinBudgetChange = (value) => {
    const nextMinBudget = normalizeBudgetValue(value, DEFAULT_MIN_BUDGET);
    setMinBudget(Math.min(nextMinBudget, maxBudget));
  };

  const handleMaxBudgetChange = (value) => {
    const nextMaxBudget = normalizeBudgetValue(value, DEFAULT_MAX_BUDGET);
    setMaxBudget(Math.max(nextMaxBudget, minBudget));
  };

  const savePreferences = async () => {
    try {
      setIsSavingProfile(true);

      await updateProfile({
        preferredCuisine: selectedFoods,
        favoriteFoodCategories: selectedFoods,
        preferredModifiers: selectedTastePreferences,
        defaultBudget: Number(maxBudget),
        defaultMinBudget: Number(minBudget),
        defaultMaxBudget: Number(maxBudget),
        defaultDistance: Number(distance),
      });

      setIsEditing(false);
      setStatusMessage('Preferences saved successfully.');
    } catch (error) {
      console.error('Failed to save preferences:', error);
      setStatusMessage(error.message || 'Failed to save preferences.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const resetPreferences = async () => {
    const defaultMinBudgetValue = DEFAULT_MIN_BUDGET;
    const defaultMaxBudgetValue = DEFAULT_MAX_BUDGET;
    const defaultDistanceValue = DEFAULT_WALKING_TIME_MINUTES;

    setSelectedFoods(DEFAULT_FOODS);
    setSelectedTastePreferences(DEFAULT_TASTE_PREFERENCES);
    setMinBudget(defaultMinBudgetValue);
    setMaxBudget(defaultMaxBudgetValue);
    setDistance(defaultDistanceValue);
    setIsEditing(false);

    try {
      setIsSavingProfile(true);

      await updateProfile({
        preferredCuisine: DEFAULT_FOODS,
        favoriteFoodCategories: DEFAULT_FOODS,
        preferredModifiers: DEFAULT_TASTE_PREFERENCES,
        defaultBudget: defaultMaxBudgetValue,
        defaultMinBudget: defaultMinBudgetValue,
        defaultMaxBudget: defaultMaxBudgetValue,
        defaultDistance: defaultDistanceValue,
      });

      setStatusMessage('Preferences reset to default.');
    } catch (error) {
      console.error('Failed to reset preferences:', error);
      setStatusMessage(error.message || 'Failed to reset preferences.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <AppShell width="standard">
      <PageHeader
        eyebrow="Your Food Hub"
        title="Food Preferences"
        description="Set your default food interests, budget range, and walking time so Forkcast can personalize suggestions before you start chatting."
        action={statusMessage ? (
          <div className="inline-flex items-center gap-2 rounded-2xl border border-orange-200 bg-white/80 px-4 py-3 text-sm font-bold text-orange-700 shadow-sm backdrop-blur-sm">
            <Sparkles size={16} />
            <span>{statusMessage}</span>
          </div>
        ) : null}
      />

          {isLoadingProfile ? (
            <div className="rounded-[2rem] border border-orange-100 bg-white/80 p-10 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)]">
              <div className="flex items-center justify-center gap-3 py-16 text-stone-600">
                <Loader2 size={24} className="animate-spin" />
                <span className="text-base font-bold">Loading your preferences...</span>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-2xl bg-orange-50 p-3 text-orange-600">
                      <Utensils size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Selected foods
                      </p>
                      <p className="text-2xl font-black text-stone-900">
                        {selectedFoodObjects.length}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedFoodObjects.map((food) => (
                      <span
                        key={food.id}
                        className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-sm font-bold text-orange-800"
                      >
                        <span>{food.emoji}</span>
                        <span>{food.label}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                      <Leaf size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Taste habits
                      </p>
                      <p className="text-2xl font-black text-stone-900">
                        {selectedTasteObjects.length}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedTasteObjects.map((taste) => (
                      <span
                        key={taste.id}
                        className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-800"
                      >
                        <taste.Icon size={14} />
                        <span>{taste.label}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
                      <Wallet size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Budget range
                      </p>
                      <p className="text-2xl font-black text-stone-900">{budgetSummary}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-stone-600">
                    Forkcast will prioritize homepage cards inside this range.
                  </p>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-2xl bg-sky-50 p-3 text-sky-600">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Walking time
                      </p>
                      <p className="text-2xl font-black text-stone-900">{distance} min</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-stone-600">
                    Nearby recommendations use your saved walking time.
                  </p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.6fr_0.72fr]">
                <div className="space-y-6">
                  <div className="rounded-[2rem] border border-orange-100 bg-white/82 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)] backdrop-blur-sm">
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-2xl font-black text-stone-900">Favorite Foods</h2>
                        <p className="mt-1 text-sm font-medium text-stone-500">
                          Choose the food types Forkcast should prioritize by default.
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1.5 text-sm font-bold ${
                          isEditing
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-stone-100 text-stone-600 border border-stone-200'
                        }`}
                      >
                        {isEditing ? 'Editing enabled' : 'View only'}
                      </span>
                    </div>

                    <div className="mb-5 rounded-3xl border border-orange-100 bg-orange-50/60 p-4">
                      <p className="mb-3 text-sm font-black text-stone-700">Currently selected</p>
                      <div className="flex flex-wrap gap-3">
                        {selectedFoodObjects.map((food) => (
                          <span
                            key={food.id}
                            className="inline-flex items-center gap-2 rounded-2xl border border-orange-200 bg-white px-4 py-2 text-sm font-bold text-stone-800 shadow-sm"
                          >
                            <span className="text-base">{food.emoji}</span>
                            <span>{food.label}</span>
                            <Check size={15} className="text-orange-500" />
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {FOOD_OPTIONS.map((food) => {
                        const isSelected = selectedFoods.includes(food.id);

                        return (
                          <button
                            key={food.id}
                            type="button"
                            onClick={() => toggleFood(food.id)}
                            className={`rounded-2xl border px-4 py-4 text-left transition ${
                              isSelected
                                ? 'border-orange-300 bg-orange-50 shadow-sm'
                                : 'border-stone-200 bg-white hover:border-orange-200 hover:bg-orange-50/40'
                            } ${isEditing ? 'cursor-pointer' : 'cursor-not-allowed opacity-90'}`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{food.emoji}</span>
                                <div>
                                  <p className="text-base font-black text-stone-900">{food.label}</p>
                                  <p className="text-xs font-medium text-stone-500">
                                    {isSelected ? 'Selected' : 'Tap to add'}
                                  </p>
                                </div>
                              </div>

                              <div
                                className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                                  isSelected
                                    ? 'border-orange-400 bg-orange-500 text-white'
                                    : 'border-stone-300 bg-white text-transparent'
                                }`}
                              >
                                <Check size={14} />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-orange-100 bg-white/82 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)] backdrop-blur-sm">
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-2xl font-black text-stone-900">Taste Preferences</h2>
                        <p className="mt-1 text-sm font-medium text-stone-500">
                          Add flavour and diet signals Forkcast should consider when ranking recommendations.
                        </p>
                      </div>
                      <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                        <Flame size={20} />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {TASTE_OPTIONS.map((taste) => {
                        const isSelected = selectedTastePreferences.includes(taste.id);

                        return (
                          <button
                            key={taste.id}
                            type="button"
                            onClick={() => toggleTastePreference(taste.id)}
                            className={`rounded-2xl border px-4 py-4 text-left transition ${
                              isSelected
                                ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                                : 'border-stone-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40'
                            } ${isEditing ? 'cursor-pointer' : 'cursor-not-allowed opacity-90'}`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                  <taste.Icon size={19} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-base font-black text-stone-900">{taste.label}</p>
                                  <p className="mt-1 text-xs font-medium leading-5 text-stone-500">{taste.detail}</p>
                                </div>
                              </div>

                              <div
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                  isSelected
                                    ? 'border-emerald-400 bg-emerald-500 text-white'
                                    : 'border-stone-300 bg-white text-transparent'
                                }`}
                              >
                                <Check size={14} />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-orange-100 bg-white/82 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)] backdrop-blur-sm">
                    <div className="mb-5">
                      <h2 className="text-2xl font-black text-stone-900">Budget Preference</h2>
                      <p className="mt-1 text-sm font-medium text-stone-500">
                        Pick the price range you usually want Forkcast to focus on.
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="rounded-2xl border border-stone-200 bg-white p-4">
                        <span className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">Minimum</span>
                        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3">
                          <span className="text-xl font-black text-orange-600">$</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={minBudget}
                            onChange={(event) => handleMinBudgetChange(event.target.value)}
                            className="min-w-0 flex-1 bg-transparent text-2xl font-black text-stone-900 outline-none"
                          />
                        </div>
                      </label>

                      <label className="rounded-2xl border border-stone-200 bg-white p-4">
                        <span className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">Maximum</span>
                        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3">
                          <span className="text-xl font-black text-orange-600">$</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={maxBudget}
                            onChange={(event) => handleMaxBudgetChange(event.target.value)}
                            className="min-w-0 flex-1 bg-transparent text-2xl font-black text-stone-900 outline-none"
                          />
                        </div>
                      </label>
                    </div>

                    <p className="mt-4 text-sm font-medium text-stone-500">
                      Homepage recommendations use this as a price range, while chat still treats the maximum as your default cap.
                    </p>
                  </div>

                  <div className="rounded-[2rem] border border-orange-100 bg-white/82 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)] backdrop-blur-sm">
                    <div className="mb-5">
                      <h2 className="text-2xl font-black text-stone-900">Walking Time</h2>
                      <p className="mt-1 text-sm font-medium text-stone-500">
                        Set the default walking time for nearby food recommendations.
                      </p>
                    </div>

                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4">
                        <input
                          type="number"
                          min="5"
                          max="30"
                          step="1"
                          value={distance}
                          onChange={(event) => handleDistanceChange(event.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-2xl font-black text-stone-900 outline-none"
                        />
                        <span className="text-lg font-bold text-stone-500">min</span>
                        <MapPin size={20} className="text-orange-500" />
                      </div>

                      <div className="flex flex-wrap gap-3">
                        {WALKING_TIME_OPTIONS.map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setDistance(value)}
                            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                              distance === value
                                ? 'bg-orange-500 text-white shadow-sm'
                                : 'border border-stone-200 bg-white text-stone-600 hover:border-orange-200 hover:text-orange-700'
                            }`}
                          >
                            {value} min
                          </button>
                        ))}
                      </div>

                      <p className="text-sm font-medium text-stone-500">
                        Recommended range: 5–15 min. Maximum allowed: 30 min.
                      </p>
                    </div>
                  </div>
                </div>

                <aside className="xl:sticky xl:top-6 xl:h-fit">
                  <div className="rounded-[2rem] border border-orange-100 bg-white/88 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.42)] backdrop-blur-sm">
                    <div className="mb-5">
                      <h2 className="text-2xl font-black text-stone-900">Actions</h2>
                      <p className="mt-1 text-sm font-medium text-stone-500">
                        Save your changes after editing.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing((current) => !current);
                          setStatusMessage(
                            isEditing
                              ? 'Editing turned off.'
                              : 'Editing turned on. You can now change food preferences.'
                          );
                        }}
                        className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-black text-white shadow-sm transition ${
                          isEditing
                            ? 'bg-orange-500 hover:bg-orange-600'
                            : 'bg-[#718238] hover:bg-[#60702f]'
                        }`}
                      >
                        <Edit3 size={18} />
                        {isEditing ? 'Finish Editing' : 'Edit Preferences'}
                      </button>

                      <button
                        type="button"
                        onClick={savePreferences}
                        disabled={isSavingProfile}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#a5be00] px-4 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#8fa600] disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {isSavingProfile ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Save size={18} />
                        )}
                        Save Preferences
                      </button>

                      <button
                        type="button"
                        onClick={resetPreferences}
                        disabled={isSavingProfile}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm font-bold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <RotateCcw size={18} />
                        Reset to Default
                      </button>
                    </div>

                    <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/70 p-4">
                      <p className="text-sm font-black text-stone-800">Current summary</p>
                      <ul className="mt-3 space-y-2 text-sm font-medium text-stone-600">
                        <li>
                          <span className="font-bold text-stone-800">Foods:</span>{' '}
                          {selectedFoodObjects.map((item) => item.label).join(', ')}
                        </li>
                        <li>
                          <span className="font-bold text-stone-800">Taste:</span>{' '}
                          {selectedTasteObjects.length
                            ? selectedTasteObjects.map((item) => item.label).join(', ')
                            : 'No extra taste signals'}
                        </li>
                        <li>
                          <span className="font-bold text-stone-800">Budget:</span>{' '}
                          {budgetSummary}
                        </li>
                        <li>
                          <span className="font-bold text-stone-800">Walking time:</span> {distance} min
                        </li>
                      </ul>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
    </AppShell>
  );
}
