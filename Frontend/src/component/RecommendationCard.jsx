import React from 'react';
import { Heart, ExternalLink, MapPin, Trash2 } from 'lucide-react';
import { FOOD_CARD_BACKGROUND_SRC } from '../constants/foodCard.js';
import { submitFeedback } from '../services/feedbackApi.js';
import { useToast } from '../hooks/useToast.js';
import MenuImage from './common/MenuImage.jsx';

const renderReasonTags = (tags) => {
  if (!tags || tags.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {tags.slice(0, 4).map((tag, index) => (
        <span
          key={index}
          className="inline-flex items-center rounded-full border border-orange-200/50 bg-white/90 px-2 py-0.5 text-xs font-medium text-orange-700 backdrop-blur-sm"
        >
          {tag}
        </span>
      ))}
    </div>
  );
};

const formatPrice = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return `$${amount.toFixed(2)}`;
};

const getCardPriceText = (priceInfo) => {
  if (!priceInfo) return '';

  if (priceInfo.isCombo) {
    const firstPrice = formatPrice(priceInfo.item1Price);
    const secondPrice = formatPrice(priceInfo.item2Price);
    const totalPrice = formatPrice(priceInfo.totalPrice);

    if (firstPrice && secondPrice && totalPrice) {
      return `${firstPrice} + ${secondPrice} = ${totalPrice}`;
    }

    if (totalPrice) {
      return `Total: ${totalPrice}`;
    }
  }

  return formatPrice(priceInfo.totalPrice) || priceInfo.displayText || 'Price unavailable';
};

const getWalkingTimeLabel = (distanceLabel, distanceMinutes) => {
  const minutes = Number(distanceMinutes);
  if (Number.isFinite(minutes) && minutes > 0) {
    return `${Math.round(minutes)} min walk`;
  }

  if (!distanceLabel) return '';

  const rawLabel = String(distanceLabel);
  const cleanedLabel = rawLabel
    .replace(/\s*[·•]\s*[\d.]+\s*k?m\b/gi, '')
    .replace(/\b[\d.]+\s*k?m\b/gi, '')
    .trim();

  return /\bmin\b/i.test(cleanedLabel) || !/\b[\d.]+\s*k?m\b/i.test(rawLabel)
    ? cleanedLabel
    : '';
};

export default function RecommendationCard({
  id,
  dish,
  reasonTags,
  fullReason,
  priceInfo,
  heroImage,
  heroImageKey,
  body,
  restaurants,
  title,
  distanceLabel,
  distanceMinutes,
  isFavorite = false,
  isSavingFavorite = false,
  onFavoriteToggle,
  onDelete,
  showDeleteButton = false,
  showFeedbackButtons = false,
  feedbackPage = 'recommendation_card',
}) {
  const { showToast } = useToast();
  const displayDish = dish || title || 'Recommendation';
  const cardPriceText = getCardPriceText(priceInfo);
  const walkingTimeLabel = getWalkingTimeLabel(distanceLabel, distanceMinutes);

  const handleRecommendationFeedback = async ({ helpful }) => {
    try {
      await submitFeedback({
        type: 'recommendation',
        rating: helpful ? 5 : 2,
        message: helpful
          ? `Good recommendation match: ${displayDish}`
          : `Not a good recommendation match: ${displayDish}`,
        page: feedbackPage,
        relatedMenuId: id,
      });
      showToast(helpful ? 'Thanks, Forkcast will learn from that.' : 'Got it, we will tune recommendations.', 'success');
    } catch (error) {
      console.error('Failed to submit recommendation feedback:', error);
      showToast(error.message || 'Failed to submit feedback.', 'error');
    }
  };

  return (
    <article className="group overflow-hidden rounded-[28px] border border-stone-100/80 bg-white shadow-[0_8px_32px_rgba(93,64,55,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(93,64,55,0.15)]">
      <div className="relative h-56 overflow-hidden bg-linear-to-br from-orange-50 to-amber-50">
        <MenuImage
          src={heroImage || FOOD_CARD_BACKGROUND_SRC}
          imageGroupKey={heroImageKey}
          alt={displayDish}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-linear-to-t from-black/30 via-black/10 to-transparent opacity-70" />

        <div className="absolute right-4 top-4 z-20 flex gap-2">
          {showDeleteButton && onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/90 text-rose-500 shadow-md backdrop-blur-sm transition hover:scale-105 hover:bg-rose-50"
              aria-label={`Remove ${displayDish} from favorites`}
              title="Remove from favorites"
            >
              <Trash2 size={18} />
            </button>
          ) : null}

          {onFavoriteToggle ? (
            <button
              type="button"
              onClick={onFavoriteToggle}
              disabled={isSavingFavorite}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 shadow-md backdrop-blur-sm transition ${
                isFavorite
                  ? 'bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-white/90 text-rose-500 hover:scale-105 hover:bg-rose-50'
              } ${isSavingFavorite ? 'cursor-not-allowed opacity-60' : ''}`}
              aria-label={isFavorite ? `Remove ${displayDish} from favorites` : `Save ${displayDish} to favorites`}
              aria-pressed={isFavorite}
              title={isFavorite ? 'Saved' : 'Save to favorites'}
            >
              <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          ) : null}
        </div>

        <div className="absolute inset-x-0 bottom-0 space-y-2 p-6">
          {restaurants && restaurants.length > 1 ? (
            <div className="inline-flex items-center rounded-full bg-orange-500/90 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">
              🍽️ Combo Deal
            </div>
          ) : null}

          <h3 className="text-3xl font-bold tracking-tight text-white drop-shadow-lg">
            {displayDish}
          </h3>

          {renderReasonTags(reasonTags)}

          {!reasonTags?.length && fullReason ? (
            <p className="max-w-2xl text-sm font-medium leading-6 text-white/95 drop-shadow">
              {fullReason}
            </p>
          ) : null}

          {walkingTimeLabel ? (
            <div className="inline-flex w-fit items-center rounded-full border border-white/60 bg-white/90 px-3 py-1 text-xs font-bold text-orange-700 shadow-sm backdrop-blur-sm">
              📍 {walkingTimeLabel}
            </div>
          ) : null}

          {priceInfo ? (
            <div
              className={`mt-3 inline-flex items-center rounded-full border shadow-sm backdrop-blur-sm ${
                priceInfo.isCombo
                  ? 'border-orange-300/80 bg-white/95 px-4 py-2'
                  : 'border-orange-200/80 bg-white/95 px-4 py-1.5'
              }`}
            >
              <span
                className={`font-bold text-orange-600 ${
                  priceInfo.isCombo ? 'text-sm' : 'text-base'
                }`}
              >
                {cardPriceText}
              </span>
              {priceInfo.isCombo ? (
                <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-500">
                  Combo
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 border-t border-stone-100/60 bg-linear-to-b from-white to-stone-50/50 p-6">
        {body ? (
          <div className="rounded-2xl border border-stone-100/80 bg-stone-50/70 px-4 py-3">
            <p className="text-[13px] font-medium leading-6 text-stone-600">
              {body}
            </p>
          </div>
        ) : null}

        {showFeedbackButtons ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3">
            <span className="text-xs font-black uppercase tracking-[0.16em] text-orange-700">Was this useful?</span>
            <button
              type="button"
              onClick={() => handleRecommendationFeedback({ helpful: true })}
              className="rounded-full border border-lime-200 bg-white px-3 py-1.5 text-xs font-black text-lime-700 transition hover:bg-lime-50"
            >
              👍 Good match
            </button>
            <button
              type="button"
              onClick={() => handleRecommendationFeedback({ helpful: false })}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-black text-stone-600 transition hover:bg-stone-50"
            >
              👎 Not for me
            </button>
          </div>
        ) : null}

        {restaurants && restaurants.length > 0 ? (
          <div className="space-y-2 pt-2">
            {restaurants.map((restaurant, index) => (
              <div
                key={`${restaurant.name}-${index}`}
                className="flex flex-col gap-2 rounded-2xl border border-stone-100 bg-white/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-800">
                    <MapPin size={15} className="shrink-0 text-orange-500" />
                    <span className="truncate">{restaurant.name}</span>
                  </div>
                  {getWalkingTimeLabel(restaurant.distanceLabel, restaurant.distanceMinutes) ? (
                    <p className="mt-1 text-xs font-semibold text-stone-500">
                      {getWalkingTimeLabel(restaurant.distanceLabel, restaurant.distanceMinutes)}
                    </p>
                  ) : null}
                </div>

                {restaurant.mapUrl ? (
                  <a
                    href={restaurant.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
                  >
                    View map
                    <ExternalLink size={14} />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
