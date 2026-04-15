import { Edit3, Plus, Minus, RotateCcw, Save, Utensils } from 'lucide-react';
import { useMemo, useState } from 'react';
import Navbar from '../component/Navbar';

const FOOD_OPTIONS = [
  { id: 'sushi', label: 'Sushi', emoji: '🍣', accent: 'border-rose-200 bg-rose-50 text-rose-900' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱', accent: 'border-emerald-200 bg-emerald-50 text-emerald-900' },
  { id: 'burger', label: 'Burger', emoji: '🍔', accent: 'border-amber-200 bg-amber-50 text-amber-900' },
  { id: 'salad', label: 'Salad', emoji: '🥗', accent: 'border-lime-200 bg-lime-50 text-lime-900' },
  { id: 'noodles', label: 'Noodles', emoji: '🍜', accent: 'border-orange-200 bg-orange-50 text-orange-900' },
  { id: 'drinks', label: 'Drinks', emoji: '🧋', accent: 'border-sky-200 bg-sky-50 text-sky-900' },
];

const budgetLabels = ['Low', 'Moderate', 'Flexible', 'Treat'];

export default function Preferences() {
  const [selectedFoods, setSelectedFoods] = useState(['sushi', 'vegan', 'burger']);
  const [budget, setBudget] = useState(2);
  const [distance, setDistance] = useState(500);
  const [isEditing, setIsEditing] = useState(false);
  const [showFoodPicker, setShowFoodPicker] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  const activeFoods = useMemo(
    () => FOOD_OPTIONS.filter((food) => selectedFoods.includes(food.id)),
    [selectedFoods]
  );

  const toggleFood = (foodId) => {
    if (!isEditing) {
      setStatusMessage('Tap Edit Food Preferences before changing foods.');
      return;
    }

    setSelectedFoods((current) =>
      current.includes(foodId)
        ? current.filter((id) => id !== foodId)
        : [...current, foodId]
    );
    setStatusMessage('');
  };

  const resetPreferences = () => {
    setSelectedFoods(['sushi', 'vegan', 'burger']);
    setBudget(2);
    setDistance(500);
    setIsEditing(false);
    setShowFoodPicker(true);
    setStatusMessage('Preferences reset.');
  };

  const savePreferences = () => {
    setIsEditing(false);
    setStatusMessage('Preferences saved.');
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
        <section className="mx-auto max-w-5xl">
          <div className="mb-5">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
              Your Kitchen
            </p>
            <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
              Food Preferences
            </h1>
            <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
              Tune your default food, budget, and search radius before Forkcast starts looking.
            </p>
            {statusMessage ? (
              <p className="mt-4 inline-flex rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-sm font-bold text-orange-700 shadow-sm">
                {statusMessage}
              </p>
            ) : null}
          </div>

          <div className="rounded-[1.5rem] border border-orange-100/80 bg-[#fff9ed]/90 p-4 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl md:p-5">
            <div className="grid gap-4 lg:grid-cols-[170px_1fr_220px] lg:items-start">
              <div>
                <h2 className="inline-flex rounded-xl border border-orange-200/70 bg-white/65 px-3 py-2 text-sm font-black leading-tight tracking-[0.03em] text-stone-800 shadow-sm backdrop-blur-sm md:text-base">
                  Preference
                  <br />
                  Food
                </h2>
              </div>

              <div className="rounded-2xl border border-lime-900/40 bg-white/55 p-3 shadow-inner">
                <div className="flex flex-wrap gap-3">
                  {activeFoods.map((food) => (
                    <button
                      key={food.id}
                      type="button"
                      onClick={() => toggleFood(food.id)}
                      className={`rounded-xl border px-3 py-2 text-sm font-extrabold transition active:scale-95 ${
                        isEditing
                          ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'
                          : 'cursor-not-allowed opacity-90'
                      } ${food.accent}`}
                    >
                      <span className="mr-1.5">{food.emoji}</span>
                      {food.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShowFoodPicker((current) => !current)}
                    className="ml-auto flex h-9 w-9 items-center justify-center rounded-full border border-lime-900/30 bg-white/70 text-lime-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-lime-50 active:scale-95"
                    aria-label="Customize food preferences"
                  >
                    {showFoodPicker ? <Minus size={18} /> : <Plus size={18} />}
                  </button>
                </div>

                <p className="mt-3 text-right text-xs font-semibold text-stone-600">
                  Customize
                </p>
              </div>

              <div className="grid gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing((current) => !current);
                    setShowFoodPicker(true);
                    setStatusMessage(isEditing ? 'Food editing turned off.' : 'Food editing turned on.');
                  }}
                  className={`flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-black leading-tight text-white shadow-md transition hover:-translate-y-0.5 active:scale-95 ${
                    isEditing ? 'bg-orange-500 hover:bg-orange-600' : 'bg-[#718238] hover:bg-[#5f702e]'
                  }`}
                >
                  <Edit3 size={18} />
                  {isEditing ? 'Done Editing' : 'Edit Food Preferences'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFoodPicker((current) => !current);
                    setStatusMessage(showFoodPicker ? 'Food picker hidden.' : 'Food picker ready.');
                  }}
                  className="flex items-center justify-center gap-3 rounded-xl bg-[#718238] px-4 py-3 text-sm font-black leading-tight text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#5f702e] active:scale-95"
                >
                  <span className="flex items-center gap-1">
                    <Plus size={16} />
                    <Minus size={16} />
                  </span>
                  Add/Remove Preferences
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-[170px_1fr_220px] lg:items-center">
              <div>
                <h2 className="inline-flex rounded-xl border border-orange-200/70 bg-white/65 px-3 py-2 text-sm font-black leading-tight tracking-[0.03em] text-stone-800 shadow-sm backdrop-blur-sm md:text-base">
                  Prefer Budget
                </h2>
              </div>

              <div className="rounded-2xl border border-lime-900/40 bg-white/55 px-4 py-3 shadow-inner">
                <div className="mb-3 grid grid-cols-4 gap-2 text-center">
                  <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-black text-stone-800">
                    <span className="text-base leading-none">🪙</span>
                    <span>$5-10</span>
                  </span>
                  <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-black text-stone-800">
                    <span className="text-base leading-none">🪙🪙</span>
                    <span>$10-20</span>
                  </span>
                  <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-black text-stone-800">
                    <span className="text-base leading-none">🪙🪙🪙</span>
                    <span>$20-35</span>
                  </span>
                  <span className="flex min-w-0 flex-col items-center gap-1 text-sm font-black text-stone-800">
                    <span className="text-base leading-none">🪙🪙🪙🪙</span>
                    <span>$35+</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="4"
                  value={budget}
                  onChange={(event) => setBudget(Number(event.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#b65b43]"
                />
                <p className="mt-3 text-sm font-medium text-stone-700">
                  Current preference: <span className="font-black">${budgetLabels[budget - 1]}</span>
                </p>
              </div>

              <div className="hidden lg:block" />
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-[170px_1fr_220px] lg:items-start">
              <div>
                <h2 className="inline-flex rounded-xl border border-orange-200/70 bg-white/65 px-3 py-2 text-sm font-black leading-tight tracking-[0.03em] text-stone-800 shadow-sm backdrop-blur-sm md:text-base">
                  Default Search
                  <br />
                  Distance
                </h2>
              </div>

              <div>
                <div className="flex items-center rounded-2xl border border-lime-900/40 bg-white/55 px-4 py-3 shadow-inner">
                  <input
                    type="number"
                    min="100"
                    max="50000"
                    step="100"
                    value={distance}
                    onChange={(event) => setDistance(Number(event.target.value))}
                    className="min-w-0 flex-1 bg-transparent text-xl font-medium text-stone-800 outline-none"
                  />
                  <span className="mr-4 text-xl font-bold text-stone-700">m</span>
                  <RotateCcw size={24} className="text-lime-900/80" />
                </div>
                <p className="mt-2 text-sm font-medium text-stone-600">
                  Set your default restaurant search radius. Maximum 50km.
                </p>
              </div>

              <div className="flex gap-3 lg:flex-col">
                <button
                  type="button"
                  onClick={savePreferences}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#a5be00] px-4 py-2.5 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#4f772d] active:scale-95"
                >
                  <Save size={17} />
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={resetPreferences}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white/70 px-4 py-2.5 text-sm font-bold text-stone-600 transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
                >
                  <Utensils size={17} />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {showFoodPicker ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {FOOD_OPTIONS.map((food) => {
              const isSelected = selectedFoods.includes(food.id);

              return (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => toggleFood(food.id)}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm font-black transition active:scale-95 ${
                    isSelected
                      ? 'border-orange-200 bg-orange-50 text-orange-800 shadow-sm'
                      : 'border-white/70 bg-white/55 text-stone-500 hover:bg-white'
                  }`}
                >
                  <span className="mr-2 text-lg">{food.emoji}</span>
                  {food.label}
                </button>
              );
            })}
          </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
