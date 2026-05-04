import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const fallbackDistanceOptions = [
  { value: '5', label: 'Within 5 min' },
  { value: '10', label: 'Within 10 min' },
  { value: '15', label: 'Within 15 min' },
  { value: '20', label: 'Within 20 min' },
  { value: '25', label: 'Within 25 min' },
  { value: '30', label: 'Within 30 min' },
];

const buildDecisionPrompt = ({ budget, categoryLabel, distanceLabel, distanceValue }) => {
  const safeBudget = Number(budget) || 15;
  const safeCategoryLabel = categoryLabel || 'food';
  const safeDistanceLabel = distanceLabel || `Within ${distanceValue || 10} min`;

  return `I have $${safeBudget}, want ${safeCategoryLabel}, and can walk ${safeDistanceLabel.toLowerCase()}. Pick a nearby meal for me.`;
};

export default function QuickDecisionBar({
  budget,
  setBudget,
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

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isDistanceOpen, setIsDistanceOpen] = useState(false);

  const categoryRef = useRef(null);
  const distanceRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (categoryRef.current && !categoryRef.current.contains(event.target)) setIsCategoryOpen(false);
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

  const handlePickMeal = () => {
    const prompt = buildDecisionPrompt({
      budget,
      categoryLabel: currentCategory?.label || selectedCategory,
      distanceLabel: currentDistanceLabel,
      distanceValue: distance,
    });

    navigate('/chat', {
      state: {
        budget: Number(budget),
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
    <div className="w-full max-w-5xl mx-auto bg-[#fff7e7]/58 backdrop-blur-[3px] border border-[#d8a062]/28 rounded-[1.75rem] lg:rounded-[2.5rem] p-2.5 lg:p-3 shadow-[0_18px_48px_-36px_rgba(111,61,38,0.45)] grid grid-cols-2 lg:flex lg:flex-row items-center gap-2.5 lg:gap-3 box-border">
      <div className="relative col-span-1 lg:w-48 min-w-0" ref={categoryRef}>
        <div
          onClick={() => setIsCategoryOpen(!isCategoryOpen)}
          className={`w-full h-12 lg:h-14 px-3 lg:px-6 bg-[#fff7e7]/58 rounded-2xl lg:rounded-full border ${isCategoryOpen ? 'border-[#c44a28]/45 shadow-inner' : 'border-[#d8a062]/28'} flex items-center justify-between gap-1 lg:gap-3 cursor-pointer hover:bg-[#fff7e7]/78 hover:border-[#c44a28]/35 transition-all select-none`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3 min-w-0">
            <span className="text-lg lg:text-2xl shrink-0 drop-shadow-sm transition-transform duration-300 hover:scale-110">
              {currentCategory?.icon || '🍽️'}
            </span>
            <span className="font-extrabold text-[#351207] capitalize text-[13px] lg:text-sm truncate">
              {currentCategory?.label || selectedCategory}
            </span>
          </div>
          <span className={`text-[9px] text-[#c44a28] shrink-0 transition-transform duration-300 ${isCategoryOpen ? 'rotate-180' : ''}`}>
            ▲
          </span>
        </div>

        {isCategoryOpen && (
          <div className="absolute bottom-[calc(100%+8px)] left-0 w-[220px] lg:w-64 bg-white/95 backdrop-blur-xl border border-stone-100 rounded-[1.25rem] shadow-xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <ul className="flex flex-col gap-1 max-h-72 overflow-y-auto custom-scrollbar pr-1">
              {safeCategoryOptions.map((item) => (
                <li
                  key={item.id}
                  onClick={() => {
                    setSelectedCategory(item.id);
                    setIsCategoryOpen(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer font-bold text-[13px] lg:text-sm transition-all duration-200 ${
                    selectedCategory === item.id
                      ? 'bg-amber-100 text-amber-800'
                      : 'text-stone-600 hover:bg-amber-50 hover:text-amber-600'
                  }`}
                >
                  <span className="text-lg">{item.icon || '🍽️'}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.count ? <span className="text-[11px] text-stone-400">{item.count}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="relative col-span-1 lg:w-56 min-w-0" ref={distanceRef}>
        <div
          onClick={() => setIsDistanceOpen(!isDistanceOpen)}
          className={`w-full h-12 lg:h-14 px-3 lg:px-6 bg-[#fff7e7]/58 rounded-2xl lg:rounded-full border ${isDistanceOpen ? 'border-[#c44a28]/45 shadow-inner' : 'border-[#d8a062]/28'} flex items-center justify-between gap-1 lg:gap-3 cursor-pointer hover:bg-[#fff7e7]/78 hover:border-[#c44a28]/35 transition-all select-none`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3 min-w-0">
            <span className="text-lg lg:text-2xl shrink-0 drop-shadow-sm">📍</span>
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[9px] lg:text-[10px] font-bold text-[#9a7a68] uppercase tracking-widest leading-none mb-0.5 hidden lg:block">
                Walking time
              </span>
              <span className="font-extrabold text-[#351207] text-[13px] lg:text-xs truncate">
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

      <div className="col-span-1 lg:flex-1 h-12 lg:h-14 px-3 lg:px-6 bg-[#fff7e7]/58 rounded-2xl lg:rounded-full border border-[#d8a062]/28 flex items-center gap-2 lg:gap-6 hover:bg-[#fff7e7]/78 hover:border-[#c44a28]/35 transition-colors min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-lg lg:text-2xl drop-shadow-sm">💰</span>
          <span className="hidden lg:inline font-bold text-sm text-[#7a4a32] uppercase tracking-wider">
            Budget
          </span>
          <span className="text-[#c44a28] font-black text-[14px] lg:text-xl">
            ${budget}
          </span>
        </div>
        <input
          type="range"
          min={budgetMin}
          max={budgetMax}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="flex-1 w-full min-w-0 h-1.5 lg:h-2 bg-[#e4d6c9] rounded-full appearance-none cursor-pointer accent-[#c44a28] hover:accent-[#a83c21] transition-all"
        />
      </div>

      <button
        onClick={handlePickMeal}
        className="col-span-1 lg:w-auto h-12 lg:h-14 px-3 lg:px-8 bg-[#c44a28] text-white rounded-2xl lg:rounded-full font-bold text-[14px] lg:text-lg hover:bg-[#a83c21] hover:shadow-lg hover:shadow-[#c44a28]/20 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 flex items-center justify-center gap-1.5 lg:gap-2 shrink-0 shadow-[0_10px_20px_-8px_rgba(111,61,38,0.36)] min-w-0"
      >
        <span className="text-lg lg:text-xl shrink-0">✨</span>
        <span className="truncate">Pick for me</span>
      </button>
    </div>
  );
}
