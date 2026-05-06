import { useRef } from 'react';

const SCROLL_STEP = 180;

export default function CategoryScroller({
  options = [],
  selectedValue,
  onChange,
}) {
  const scrollerRef = useRef(null);

  const scrollByStep = (direction) => {
    scrollerRef.current?.scrollBy({
      left: direction * SCROLL_STEP,
      behavior: 'smooth',
    });
  };

  return (
    <div className="col-span-2 lg:flex-[1.2] min-w-0 rounded-xl sm:rounded-[1.35rem] lg:rounded-full border border-amber-100 bg-amber-50/90 px-1.5 py-1.5 sm:px-2 sm:py-2 shadow-inner">
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/85 text-amber-700 shadow-sm transition hover:bg-amber-100 active:scale-95"
          aria-label="Scroll categories left"
        >
          ‹
        </button>

        <div
          ref={scrollerRef}
          className="mobile-scroll-x flex flex-1 touch-pan-x snap-x snap-proximity items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:snap-mandatory md:scroll-smooth"
          role="listbox"
          aria-label="Food category"
        >
          {options.map((item) => {
            const isActive = item.id === selectedValue;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange?.(item.id)}
                className={`flex h-8 sm:h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3 sm:px-3.5 text-[12px] sm:text-[13px] font-extrabold transition active:scale-95 lg:h-11 lg:px-4 lg:text-sm ${
                  isActive
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-200/80'
                    : 'bg-white/90 text-stone-700 hover:bg-amber-100 hover:text-amber-800'
                }`}
                role="option"
                aria-selected={isActive}
              >
                <span className="text-base lg:text-lg">{item.icon || '🍽️'}</span>
                <span className="whitespace-nowrap">{item.label}</span>
                {item.count ? (
                  <span className={`text-[10px] ${isActive ? 'text-white/80' : 'text-stone-400'}`}>
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByStep(1)}
          className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/85 text-amber-700 shadow-sm transition hover:bg-amber-100 active:scale-95"
          aria-label="Scroll categories right"
        >
          ›
        </button>
      </div>
    </div>
  );
}
