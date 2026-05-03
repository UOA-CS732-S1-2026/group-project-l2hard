import {
  Edit3,
  RotateCcw,
  Save,
  Utensils,
  Loader2,
  Check,
  MapPin,
  Wallet,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Navbar from '../component/Navbar';
import { getProfile, updateProfile } from '../services/profileApi.js';

const FOOD_OPTIONS = [
  { id: 'sushi', label: 'Sushi', emoji: '🍣' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
  { id: 'burger', label: 'Burger', emoji: '🍔' },
  { id: 'salad', label: 'Salad', emoji: '🥗' },
  { id: 'noodles', label: 'Noodles', emoji: '🍜' },
  { id: 'drinks', label: 'Drinks', emoji: '🧋' },
  { id: 'rice', label: 'Rice', emoji: '🍚' },
];

const BUDGET_OPTIONS = [
  { value: 1, label: 'Low', range: '$5 – $10', emoji: '🪙' },
  { value: 2, label: 'Moderate', range: '$10 – $20', emoji: '🪙🪙' },
  { value: 3, label: 'Flexible', range: '$20 – $35', emoji: '🪙🪙🪙' },
  { value: 4, label: 'Treat', range: '$35+', emoji: '🪙🪙🪙🪙' },
];

const DEFAULT_FOODS = ['burger', 'noodles', 'drinks'];

const clampBudgetToSlider = (value) => {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) return 2;
  if (numeric <= 10) return 1;
  if (numeric <= 20) return 2;
  if (numeric <= 35) return 3;
  return 4;
};

const sliderToBudgetValue = (slider) => {
  switch (Number(slider)) {
    case 1:
      return 10;
    case 2:
      return 20;
    case 3:
      return 35;
    case 4:
      return 50;
    default:
      return 20;
  }
};

const getBudgetMeta = (budget) => {
  return BUDGET_OPTIONS.find((item) => item.value === Number(budget)) || BUDGET_OPTIONS[1];
};

export default function Preferences() {
  const [selectedFoods, setSelectedFoods] = useState(DEFAULT_FOODS);
  const [budget, setBudget] = useState(2);
  const [distance, setDistance] = useState(1000);
  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const budgetMeta = useMemo(() => getBudgetMeta(budget), [budget]);

  const selectedFoodObjects = useMemo(() => {
    return FOOD_OPTIONS.filter((food) => selectedFoods.includes(food.id));
  }, [selectedFoods]);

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

        if (profile.defaultBudget !== undefined && profile.defaultBudget !== null) {
          setBudget(clampBudgetToSlider(profile.defaultBudget));
        }

        if (profile.defaultDistance !== undefined && profile.defaultDistance !== null) {
          setDistance(Number(profile.defaultDistance));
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

  const handleDistanceChange = (value) => {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      setDistance(0);
      return;
    }

    const safeValue = Math.max(100, Math.min(50000, numberValue));
    setDistance(safeValue);
  };

  const savePreferences = async () => {
    try {
      setIsSavingProfile(true);

      await updateProfile({
        preferredCuisine: selectedFoods,
        favoriteFoodCategories: selectedFoods,
        defaultBudget: sliderToBudgetValue(budget),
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
    const defaultBudgetValue = 20;
    const defaultDistanceValue = 1000;

    setSelectedFoods(DEFAULT_FOODS);
    setBudget(clampBudgetToSlider(defaultBudgetValue));
    setDistance(defaultDistanceValue);
    setIsEditing(false);

    try {
      setIsSavingProfile(true);

      await updateProfile({
        preferredCuisine: DEFAULT_FOODS,
        favoriteFoodCategories: DEFAULT_FOODS,
        defaultBudget: defaultBudgetValue,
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
        <section className="mx-auto max-w-7xl">
          <div className="mb-6">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.3em] text-orange-600/80">
              Your Kitchen
            </p>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 md:text-6xl">
                  Food Preferences
                </h1>
                <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
                  Set your default food interests, budget range, and search distance so Forkcast
                  can personalize suggestions before you start chatting.
                </p>
              </div>

              {statusMessage ? (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-orange-200 bg-white/80 px-4 py-3 text-sm font-bold text-orange-700 shadow-sm backdrop-blur-sm">
                  <Sparkles size={16} />
                  <span>{statusMessage}</span>
                </div>
              ) : null}
            </div>
          </div>

          {isLoadingProfile ? (
            <div className="rounded-[2rem] border border-orange-100 bg-white/80 p-10 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)]">
              <div className="flex items-center justify-center gap-3 py-16 text-stone-600">
                <Loader2 size={24} className="animate-spin" />
                <span className="text-base font-bold">Loading your preferences...</span>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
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
                    <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
                      <Wallet size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Budget level
                      </p>
                      <p className="text-2xl font-black text-stone-900">{budgetMeta.label}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-stone-600">
                    {budgetMeta.emoji} <span className="ml-1">{budgetMeta.range}</span>
                  </p>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-2xl bg-sky-50 p-3 text-sky-600">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-stone-400">
                        Search radius
                      </p>
                      <p className="text-2xl font-black text-stone-900">{distance}m</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-stone-600">
                    Restaurants searched within your saved distance.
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
                    <div className="mb-5">
                      <h2 className="text-2xl font-black text-stone-900">Budget Preference</h2>
                      <p className="mt-1 text-sm font-medium text-stone-500">
                        Pick the price range you usually want Forkcast to focus on.
                      </p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      {BUDGET_OPTIONS.map((item) => {
                        const active = budget === item.value;

                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => setBudget(item.value)}
                            className={`rounded-2xl border p-4 text-left transition ${
                              active
                                ? 'border-orange-300 bg-orange-50 shadow-sm'
                                : 'border-stone-200 bg-white hover:border-orange-200 hover:bg-orange-50/40'
                            }`}
                          >
                            <p className="text-lg font-black text-amber-600">{item.emoji}</p>
                            <p className="mt-2 text-base font-black text-stone-900">{item.label}</p>
                            <p className="mt-1 text-sm font-semibold text-stone-600">{item.range}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-orange-100 bg-white/82 p-6 shadow-[0_20px_60px_-35px_rgba(120,80,30,0.4)] backdrop-blur-sm">
                    <div className="mb-5">
                      <h2 className="text-2xl font-black text-stone-900">Search Distance</h2>
                      <p className="mt-1 text-sm font-medium text-stone-500">
                        Set the default distance for restaurant results.
                      </p>
                    </div>

                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4">
                        <input
                          type="number"
                          min="100"
                          max="50000"
                          step="100"
                          value={distance}
                          onChange={(event) => handleDistanceChange(event.target.value)}
                          className="min-w-0 flex-1 bg-transparent text-2xl font-black text-stone-900 outline-none"
                        />
                        <span className="text-lg font-bold text-stone-500">m</span>
                        <MapPin size={20} className="text-orange-500" />
                      </div>

                      <div className="flex flex-wrap gap-3">
                        {[500, 1000, 2000, 5000].map((value) => (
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
                            {value}m
                          </button>
                        ))}
                      </div>

                      <p className="text-sm font-medium text-stone-500">
                        Recommended range: 500m – 2000m. Maximum allowed: 50000m.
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
                          <span className="font-bold text-stone-800">Budget:</span>{' '}
                          {budgetMeta.label} ({budgetMeta.range})
                        </li>
                        <li>
                          <span className="font-bold text-stone-800">Distance:</span> {distance}m
                        </li>
                      </ul>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}