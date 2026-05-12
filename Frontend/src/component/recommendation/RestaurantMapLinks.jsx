/**
 * File responsibility: Render restaurant map links and walking-time labels.
 */
import { ExternalLink, MapPin } from 'lucide-react';
import { getWalkingTimeLabel } from './recommendationDisplay.js';

export default function RestaurantMapLinks({ restaurants }) {
  if (!restaurants || restaurants.length === 0) return null;

  return (
    <div className="space-y-2 pt-2">
      {restaurants.map((restaurant, index) => {
        const walkingTime = getWalkingTimeLabel(restaurant.distanceLabel, restaurant.distanceMinutes);
        const hasMapUrl = restaurant.mapUrl && restaurant.mapUrl !== '#';
        const locationContent = (
          <>
            <div className="flex items-center gap-2 text-sm font-bold text-stone-800">
              <MapPin size={15} className="shrink-0 text-orange-500" />
              <span className="truncate">{restaurant.name}</span>
            </div>
            {walkingTime ? <p className="mt-1 text-xs font-semibold text-stone-500">{walkingTime}</p> : null}
          </>
        );

        return (
          <div key={`${restaurant.name}-${index}`} className="flex flex-col gap-2 rounded-2xl border border-stone-100 bg-white/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            {hasMapUrl ? (
              <a href={restaurant.mapUrl} target="_blank" rel="noopener noreferrer" className="block min-w-0 rounded-xl transition hover:text-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-200">
                {locationContent}
              </a>
            ) : (
              <div className="min-w-0">{locationContent}</div>
            )}

            {hasMapUrl ? (
              <a href={restaurant.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100">
                View map
                <ExternalLink size={14} />
              </a>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
