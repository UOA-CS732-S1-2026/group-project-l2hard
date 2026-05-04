/**
 * File responsibility: Render recommendation cards inside assistant messages.
 */
import RecommendationCard from '../../RecommendationCard.jsx';

export default function ChatRecommendationList({ cards, savingFavoriteIds, onSaveFavorite }) {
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
            isSavingFavorite={savingFavoriteIds.includes(savingKey)}
            onFavoriteToggle={() => onSaveFavorite(card)}
            showFeedbackButtons
            feedbackPage="chat"
          />
        );
      })}
    </div>
  );
}
