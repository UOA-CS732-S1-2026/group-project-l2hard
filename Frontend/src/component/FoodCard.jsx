import React from 'react';
import { FOOD_CARD_BACKGROUND_SRC } from '../constants/foodCard.js';

export default function FoodCard({ name, distance, price, suggestion, image, mealType }) {
  const defaultMainImage = FOOD_CARD_BACKGROUND_SRC;

  return (
    <div
      className="group flex transform flex-col overflow-hidden rounded-3xl border border-white/40 bg-white/85 bg-cover bg-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-orange-100 hover:bg-white md:flex-row"
      style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.82), rgba(255,255,255,0.9)), url('${FOOD_CARD_BACKGROUND_SRC}')` }}
    >
      <div className="w-full md:w-60 md:h-auto h-48 shrink-0 relative overflow-hidden">
        <img 
          src={image || defaultMainImage} 
          alt={name} 
          className="w-full h-full object-cover rounded-3xl md:rounded-l-3xl md:rounded-r-none transition-transform duration-500 group-hover:scale-105" 
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-900/10 via-transparent to-transparent opacity-60"></div>
      </div>
      <div className="flex-1 p-8 flex flex-col justify-between gap-6">
        <div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <span className="text-[11px] font-bold text-orange-700 bg-orange-100 px-3 py-1.5 rounded-full tracking-wider uppercase">
              {mealType}
            </span>
            <div className="px-3.5 py-1.5 bg-orange-50 border border-orange-100 rounded-full shrink-0">
              <span className="text-xl font-black text-orange-600">
                ${price}
              </span>
              <span className="text-sm font-bold text-orange-400">/set</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3 mt-1">
            <h3 className="flex-1 text-2xl font-extrabold text-stone-900 truncate tracking-tight">{name}</h3>
            <div className="flex items-center gap-1.5 shrink-0 bg-stone-50 px-2.5 py-1 rounded-full text-xs font-medium text-stone-500">
                📍 within {distance} sector
            </div>
          </div>
        </div>

        <div className="bg-[#fcf9f2] p-6 rounded-3xl border border-stone-100 shadow-inner relative overflow-hidden group">
          <div className="absolute top-2.5 right-3.5 text-2xl opacity-10 group-hover:opacity-100 transition-opacity">💡</div>
          <p className="text-stone-600 text-[13px] font-medium leading-relaxed relative z-10 pr-6">
            {suggestion}
          </p>
        </div>

      </div>

    </div>
  );
}
