/**
 * File responsibility: Render recommendation cards inside assistant messages.
 */
import { isOfferFavorited } from '../../../features/favorites/favoriteKeys.js';
import RecommendationCard from '../../RecommendationCard.jsx';

export default function ChatRecommendationList({ cards, favoriteLookup, savingFavoriteIds, onFavoriteToggle }) {
  return (
    <div className="grid gap-4">
      {cards.map((card) => {
        const savingKey = card.id || card.title || card.dish;
        return (
          <RecommendationCard
            key={card.id}
            id={card.id}
            dish={card.dish || card.title}
            reasonTags={card.reasonTags}
            fullReason={card.fullReason}
            priceInfo={card.priceInfo}
            heroImage={card.heroImage}
            body={card.body}
            distanceLabel={card.distanceLabel}
            restaurants={card.restaurants}
            title={card.title}
            isFavorite={isOfferFavorited(card, favoriteLookup)}
            isSavingFavorite={savingFavoriteIds.includes(savingKey)}
            onFavoriteToggle={() => onFavoriteToggle(card)}
            showFeedbackButtons
            feedbackPage="chat"
          />
        );
      })}
    </div>
  );
}
