/**
 * File responsibility: Render the image and summary overlay for recommendation cards.
 */
import { FOOD_CARD_BACKGROUND_SRC } from '../../constants/foodCard.js';
import MenuImage from '../common/MenuImage.jsx';
import ReasonTags from './ReasonTags.jsx';
import RecommendationCardActions from './RecommendationCardActions.jsx';
import { getCardPriceText, getWalkingTimeLabel } from './recommendationDisplay.js';

export default function RecommendationCardHero({
  displayDish,
  reasonTags,
  fullReason,
  priceInfo,
  heroImage,
  heroImageKey,
  restaurants,
  distanceLabel,
  distanceMinutes,
  isFavorite,
  isSavingFavorite,
  onFavoriteToggle,
  onDelete,
  showDeleteButton,
}) {
  const cardPriceText = getCardPriceText(priceInfo);
  const walkingTimeLabel = getWalkingTimeLabel(distanceLabel, distanceMinutes);
  const primaryMapUrl = restaurants?.find((restaurant) => restaurant?.mapUrl && restaurant.mapUrl !== '#')?.mapUrl || '';
  const titleClassName = 'max-w-[calc(100%-4.75rem)] text-[clamp(1.45rem,6vw,2rem)] font-bold leading-[1.08] tracking-tight text-white drop-shadow-lg sm:max-w-full sm:text-3xl';
  const distanceClassName = 'inline-flex w-fit items-center rounded-full border border-white/60 bg-white/90 px-3 py-1 text-xs font-bold text-orange-700 shadow-sm backdrop-blur-sm';

  return (
    <div className="relative h-72 overflow-hidden bg-linear-to-br from-orange-50 to-amber-50 sm:h-56">
      <MenuImage src={heroImage || FOOD_CARD_BACKGROUND_SRC} imageGroupKey={heroImageKey} alt={displayDish} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-linear-to-t from-black/30 via-black/10 to-transparent opacity-70" />
      <RecommendationCardActions
        displayDish={displayDish}
        isFavorite={isFavorite}
        isSavingFavorite={isSavingFavorite}
        onFavoriteToggle={onFavoriteToggle}
        onDelete={onDelete}
        showDeleteButton={showDeleteButton}
      />

      <div className="absolute inset-x-0 bottom-0 space-y-2 p-4 sm:p-6">
        {restaurants && restaurants.length > 1 ? (
          <div className="inline-flex items-center rounded-full bg-orange-500/90 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">🍽️ Combo Deal</div>
        ) : null}

        <h3 className={titleClassName}>
          {primaryMapUrl ? (
            <a href={primaryMapUrl} target="_blank" rel="noopener noreferrer" className="transition hover:text-orange-100 focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-black/30">
              {displayDish}
            </a>
          ) : (
            displayDish
          )}
        </h3>
        <ReasonTags tags={reasonTags} />

        {!reasonTags?.length && fullReason ? <p className="max-w-2xl text-sm font-medium leading-6 text-white/95 drop-shadow">{fullReason}</p> : null}

        {walkingTimeLabel ? (
          primaryMapUrl ? (
            <a href={primaryMapUrl} target="_blank" rel="noopener noreferrer" className={`${distanceClassName} transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-black/30`}>📍 {walkingTimeLabel}</a>
          ) : (
            <div className={distanceClassName}>📍 {walkingTimeLabel}</div>
          )
        ) : null}

        {priceInfo ? (
          <div className={`mt-3 inline-flex items-center rounded-full border shadow-sm backdrop-blur-sm ${priceInfo.isCombo ? 'border-orange-300/80 bg-white/95 px-4 py-2' : 'border-orange-200/80 bg-white/95 px-4 py-1.5'}`}>
            <span className={`font-bold text-orange-600 ${priceInfo.isCombo ? 'text-sm' : 'text-base'}`}>{cardPriceText}</span>
            {priceInfo.isCombo ? <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-500">Combo</span> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
