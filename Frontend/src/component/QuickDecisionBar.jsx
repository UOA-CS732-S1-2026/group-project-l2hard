import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CategoryScroller from './CategoryScroller';

const fallbackDistanceOptions = [
  { value: '5', label: 'Within 5 min' },
  { value: '10', label: 'Within 10 min' },
  { value: '15', label: 'Within 15 min' },
  { value: '20', label: 'Within 20 min' },
  { value: '25', label: 'Within 25 min' },
  { value: '30', label: 'Within 30 min' },
];

const normalizeDistanceMinutes = (value, fallback = 10) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback;
  return numeric > 60 ? Math.round(numeric / 100) : numeric;
};

const normalizeDistanceLabel = (label, value) => {
  if (label && /\bmin\b/i.test(String(label))) return String(label);
  return `Within ${normalizeDistanceMinutes(value)} min`;
};

const normalizeBudgetNumber = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.round(numeric)) : fallback;
};

const formatBudgetRange = ({ minBudget, maxBudget }) => {
  const safeMinBudget = normalizeBudgetNumber(minBudget, 0);
  const safeMaxBudget = normalizeBudgetNumber(maxBudget, 15);

  if (safeMinBudget > 0 && safeMinBudget < safeMaxBudget) return `$${safeMinBudget} to $${safeMaxBudget}`;
  return `under $${safeMaxBudget}`;
};

const buildDecisionPrompt = ({ minBudget, maxBudget, categoryLabel, distanceLabel, distanceValue }) => {
  const safeCategoryLabel = categoryLabel || 'food';
  const safeDistanceLabel = normalizeDistanceLabel(distanceLabel, distanceValue);
  const budgetText = formatBudgetRange({ minBudget, maxBudget });

  return `I want ${safeCategoryLabel} with a budget of ${budgetText}, and can walk ${safeDistanceLabel.toLowerCase()}. Pick a nearby meal for me.`;
};

export default function QuickDecisionBar({
  budget,
  setBudget,
  minBudget,
  setMinBudget,
  maxBudget,
  setMaxBudget,
  category,
  setCategory,
  categoryOptions,
  cuisine,
  setCuisine,
  cuisineOptions = [],
  distance,
  setDistance,
  distanceOptions = fallbackDistanceOptions,
  budgetMin = 5,
  budgetMax = 100,
}) {
  const navigate = useNavigate();

  const selectedCategory = category || cuisine;
  const setSelectedCategory = setCategory || setCuisine;
  const safeCategoryOptions = (categoryOptions?.length ? categoryOptions : cuisineOptions).length
    ? (categoryOptions?.length ? categoryOptions : cuisineOptions)
    : [{ id: 'noodles', icon: '🍜', label: 'Noodles' }];

  const safeDistanceOptions = distanceOptions.length ? distanceOptions : fallbackDistanceOptions;

  const [isDistanceOpen, setIsDistanceOpen] = useState(false);
  const [minBudgetDraft, setMinBudgetDraft] = useState(String(minBudget ?? budgetMin));
  const [maxBudgetDraft, setMaxBudgetDraft] = useState(String(maxBudget ?? budget ?? 15));

  const distanceRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (distanceRef.current && !distanceRef.current.contains(event.target)) setIsDistanceOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentCategory =
    safeCategoryOptions.find((item) => item.id === selectedCategory) || safeCategoryOptions[0];

  const currentDistanceOption =
    safeDistanceOptions.find((item) => item.value === String(distance)) || null;

  const currentDistanceLabel = currentDistanceOption?.label || 'Walking time';
  const effectiveMinBudget = minBudget ?? budgetMin;
  const effectiveMaxBudget = maxBudget ?? budget ?? 15;

  useEffect(() => {
    setMinBudgetDraft(String(effectiveMinBudget));
  }, [effectiveMinBudget]);

  useEffect(() => {
    setMaxBudgetDraft(String(effectiveMaxBudget));
  }, [effectiveMaxBudget]);

  const commitMinBudget = () => {
    const nextMinBudget = normalizeBudgetNumber(minBudgetDraft, budgetMin);
    const currentMaxBudget = normalizeBudgetNumber(effectiveMaxBudget, 15);
    const safeMinBudget = Math.min(nextMinBudget, currentMaxBudget);

    setMinBudgetDraft(String(safeMinBudget));
    setMinBudget?.(safeMinBudget);
    if (!setMinBudget) setBudget?.(String(safeMinBudget));
  };

  const commitMaxBudget = () => {
    const nextMaxBudget = normalizeBudgetNumber(maxBudgetDraft, 15);
    const currentMinBudget = normalizeBudgetNumber(effectiveMinBudget, budgetMin);
    const safeMaxBudget = Math.max(nextMaxBudget, currentMinBudget);

    setMaxBudgetDraft(String(safeMaxBudget));
    setMaxBudget?.(safeMaxBudget);
    setBudget?.(safeMaxBudget);
  };

  const handleBudgetKeyDown = (event, commit) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
      commit();
    }
  };

  const handleMinBudgetDraftChange = (value) => {
    setMinBudgetDraft(value);

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    const currentMaxBudget = normalizeBudgetNumber(effectiveMaxBudget, 15);
    const safeMinBudget = Math.min(Math.max(0, Math.round(numericValue)), currentMaxBudget);
    setMinBudget?.(safeMinBudget);
    if (!setMinBudget) setBudget?.(String(safeMinBudget));
  };

  const handleMaxBudgetDraftChange = (value) => {
    setMaxBudgetDraft(value);

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    const currentMinBudget = normalizeBudgetNumber(effectiveMinBudget, budgetMin);
    const safeMaxBudget = Math.max(Math.round(numericValue), currentMinBudget);
    setMaxBudget?.(safeMaxBudget);
    setBudget?.(safeMaxBudget);
  };

  const handlePickMeal = () => {
    const prompt = buildDecisionPrompt({
      minBudget: effectiveMinBudget,
      maxBudget: effectiveMaxBudget,
      categoryLabel: currentCategory?.label || selectedCategory,
      distanceLabel: currentDistanceLabel,
      distanceValue: distance,
    });

    navigate('/chat', {
      state: {
        budget: Number(effectiveMaxBudget),
        minBudget: Number(effectiveMinBudget),
        maxBudget: Number(effectiveMaxBudget),
        category: selectedCategory,
        cuisine: selectedCategory,
        cuisineLabel: currentCategory?.label || selectedCategory,
        distance: String(distance),
        distanceLabel: currentDistanceLabel,
        prompt,
      },
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto bg-white/80 backdrop-blur-2xl border border-white/60 rounded-[1.15rem] sm:rounded-[1.75rem] lg:rounded-[2.5rem] p-1.5 sm:p-2.5 lg:p-3 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] grid grid-cols-2 lg:flex lg:flex-row items-center gap-1.5 sm:gap-2.5 lg:gap-3 box-border">
      <CategoryScroller
        options={safeCategoryOptions}
        selectedValue={selectedCategory}
        onChange={setSelectedCategory}
      />

      <div className="relative col-span-1 lg:w-56 min-w-0" ref={distanceRef}>
        <div
          onClick={() => setIsDistanceOpen(!isDistanceOpen)}
          className={`w-full h-10 sm:h-12 lg:h-14 px-2.5 sm:px-3 lg:px-6 bg-[#fff7e7]/58 rounded-xl sm:rounded-2xl lg:rounded-full border ${isDistanceOpen ? 'border-[#c44a28]/45 shadow-inner' : 'border-[#d8a062]/28'} flex items-center justify-between gap-1 lg:gap-3 cursor-pointer hover:bg-[#fff7e7]/78 hover:border-[#c44a28]/35 transition-all select-none`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3 min-w-0">
            <span className="text-lg lg:text-2xl shrink-0 drop-shadow-sm">📍</span>
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[9px] lg:text-[10px] font-bold text-[#9a7a68] uppercase tracking-widest leading-none mb-0.5 hidden lg:block">
                Walking time
              </span>
              <span className="font-extrabold text-[#351207] text-[12px] sm:text-[13px] lg:text-xs truncate">
                {currentDistanceLabel}
              </span>
            </div>
          </div>
          <span className={`text-[9px] text-[#c44a28] shrink-0 transition-transform duration-300 ${isDistanceOpen ? 'rotate-180' : ''}`}>
            ▲
          </span>
        </div>

        {isDistanceOpen && (
          <div className="absolute bottom-[calc(100%+8px)] right-0 w-[180px] lg:w-56 bg-white/95 backdrop-blur-xl border border-stone-100 rounded-[1.25rem] shadow-xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <ul className="flex flex-col gap-1 max-h-52 overflow-y-auto custom-scrollbar pr-1">
              {safeDistanceOptions.map((item) => (
                <li
                  key={item.value}
                  onClick={() => {
                    setDistance(item.value);
                    setIsDistanceOpen(false);
                  }}
                  className={`flex items-center px-3 py-2.5 rounded-xl cursor-pointer font-bold text-[13px] lg:text-sm transition-all duration-200 ${
                    String(distance) === item.value
                      ? 'bg-orange-100 text-[#8d2f18]'
                      : 'text-stone-600 hover:bg-orange-50 hover:text-[#c44a28]'
                  }`}
                >
                  <span className="mr-2 opacity-50 text-base">🏃‍♂️</span>
                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="col-span-1 lg:flex-1 min-h-10 sm:min-h-12 lg:h-14 px-2.5 sm:px-3 lg:px-5 bg-[#fff7e7]/58 rounded-xl sm:rounded-2xl lg:rounded-full border border-[#d8a062]/28 flex items-center gap-2 lg:gap-3 hover:bg-[#fff7e7]/78 hover:border-[#c44a28]/35 transition-colors min-w-0">
        <span className="text-lg lg:text-2xl shrink-0 drop-shadow-sm">💰</span>
        <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <label className="sr-only" htmlFor="homepage-min-budget">Minimum budget</label>
          <input
            id="homepage-min-budget"
            type="number"
            min={budgetMin}
            max={budgetMax}
            step="1"
            value={minBudgetDraft}
            onChange={(event) => handleMinBudgetDraftChange(event.target.value)}
            onBlur={commitMinBudget}
            onKeyDown={(event) => handleBudgetKeyDown(event, commitMinBudget)}
            className="min-w-0 rounded-lg border border-[#d8a062]/30 bg-white/70 px-2 py-1 text-center text-[12px] font-black text-[#351207] outline-none focus:border-[#c44a28] sm:text-sm lg:rounded-xl lg:py-1.5"
          />
          <span className="text-[11px] font-black uppercase tracking-wider text-[#9a7a68]">to</span>
          <label className="sr-only" htmlFor="homepage-max-budget">Maximum budget</label>
          <input
            id="homepage-max-budget"
            type="number"
            min={budgetMin}
            max={budgetMax}
            step="1"
            value={maxBudgetDraft}
            onChange={(event) => handleMaxBudgetDraftChange(event.target.value)}
            onBlur={commitMaxBudget}
            onKeyDown={(event) => handleBudgetKeyDown(event, commitMaxBudget)}
            className="min-w-0 rounded-lg border border-[#d8a062]/30 bg-white/70 px-2 py-1 text-center text-[12px] font-black text-[#c44a28] outline-none focus:border-[#c44a28] sm:text-sm lg:rounded-xl lg:py-1.5"
          />
        </div>
      </div>

      <button
        onClick={handlePickMeal}
        className="col-span-1 lg:w-auto h-10 sm:h-12 lg:h-14 px-3 lg:px-8 bg-[#c44a28] text-white rounded-xl sm:rounded-2xl lg:rounded-full font-bold text-[13px] sm:text-[14px] lg:text-lg hover:bg-[#a83c21] hover:shadow-lg hover:shadow-[#c44a28]/20 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-1.5 lg:gap-2 shrink-0 shadow-[0_10px_20px_-8px_rgba(111,61,38,0.36)] min-w-0"
      >
        <span className="text-lg lg:text-xl shrink-0">✨</span>
        <span className="truncate">Pick for me</span>
      </button>
    </div>
  );
}
