import React from 'react';
import MenuImage from './common/MenuImage.jsx';

const defaultMainImage = '/food-card-background.jpg';

export default function FoodCard({
  name,
  distance,
  price,
  suggestion,
  image,
  imageGroupKey,
  mealType,
  restaurantName,
  mapUrl,
}) {
  const displayPrice = typeof price === 'number' ? `$${price.toFixed(2)}` : price;

  return (
    <div className="group relative overflow-hidden bg-white/90 backdrop-blur-sm rounded-[2rem] md:rounded-[2.5rem] shadow-[0_20px_50px_rgba(120,72,24,0.08)] border border-white/80 hover:shadow-[0_25px_60px_rgba(249,115,22,0.15)] transition-all duration-300 hover:-translate-y-1">
      <div className="relative h-56 md:h-72 overflow-hidden rounded-t-[2rem] md:rounded-t-[2.5rem]">
        <MenuImage
          src={image || defaultMainImage}
          imageGroupKey={imageGroupKey}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm">
          <span className="text-xs font-black text-orange-600 tracking-wider uppercase">
            {mealType || 'Menu Item'}
          </span>
        </div>
      </div>

      <div className="p-5 md:p-7">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="min-w-0">
            <h3 className="text-xl md:text-2xl font-black text-stone-900 leading-tight">
              {name}
            </h3>
            {restaurantName ? (
              <p className="mt-2 text-sm font-bold text-stone-500">📍 {restaurantName}</p>
            ) : null}
          </div>
          <div className="shrink-0 bg-orange-50 text-orange-600 font-black px-3 py-1.5 rounded-full">
            {displayPrice}
          </div>
        </div>

        <p className="text-sm md:text-base text-stone-600 font-medium leading-relaxed mb-5">
          {suggestion}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-stone-400 uppercase tracking-wider">
            {distance}
          </span>
          {mapUrl ? (
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-black text-orange-600 hover:text-orange-700 rounded-full border border-orange-200 px-3 py-1.5 hover:bg-orange-50 transition-colors"
            >
              View Map
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
