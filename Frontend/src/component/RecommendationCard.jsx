/**
 * File responsibility: Compose the recommendation card UI from focused display components.
 */
import React from 'react';
import { submitFeedback } from '../services/feedbackApi.js';
import { useToast } from '../hooks/useToast.js';
import RecommendationCardHero from './recommendation/RecommendationCardHero.jsx';
import RecommendationFeedbackButtons from './recommendation/RecommendationFeedbackButtons.jsx';
import RestaurantMapLinks from './recommendation/RestaurantMapLinks.jsx';
import { getConciseRecommendationBody } from './recommendation/recommendationDisplay.js';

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
  const displayBody = getConciseRecommendationBody({
    displayDish,
    reasonTags,
    priceInfo,
    distanceLabel,
    distanceMinutes,
    restaurants,
  }) || body;

  const handleRecommendationFeedback = async ({ helpful }) => {
    try {
      await submitFeedback({
        type: 'recommendation',
        rating: helpful ? 5 : 2,
        message: helpful ? `Good recommendation match: ${displayDish}` : `Not a good recommendation match: ${displayDish}`,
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
    <article className="group h-full overflow-hidden rounded-[28px] border border-stone-100/80 bg-white shadow-[0_8px_32px_rgba(93,64,55,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(93,64,55,0.15)]">
      <RecommendationCardHero
        displayDish={displayDish}
        reasonTags={reasonTags}
        fullReason={fullReason}
        priceInfo={priceInfo}
        heroImage={heroImage}
        heroImageKey={heroImageKey}
        restaurants={restaurants}
        distanceLabel={distanceLabel}
        distanceMinutes={distanceMinutes}
        isFavorite={isFavorite}
        isSavingFavorite={isSavingFavorite}
        onFavoriteToggle={onFavoriteToggle}
        onDelete={onDelete}
        showDeleteButton={showDeleteButton}
      />

      <div className="space-y-4 border-t border-stone-100/60 bg-linear-to-b from-white to-stone-50/50 p-6">
        {displayBody ? (
          <div className="rounded-2xl border border-stone-100/80 bg-stone-50/70 px-4 py-3">
            <p className="whitespace-pre-line text-[13px] font-medium leading-6 text-stone-600">{displayBody}</p>
          </div>
        ) : null}

        {showFeedbackButtons ? <RecommendationFeedbackButtons onFeedback={handleRecommendationFeedback} /> : null}
        <RestaurantMapLinks restaurants={restaurants} />
      </div>
    </article>
  );
}
