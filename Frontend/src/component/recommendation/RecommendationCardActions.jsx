/**
 * File responsibility: Render favorite and delete actions for recommendation cards.
 */
import { Heart, Trash2 } from 'lucide-react';

export default function RecommendationCardActions({ displayDish, isFavorite, isSavingFavorite, onFavoriteToggle, onDelete, showDeleteButton }) {
  return (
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
          className={`inline-flex h-10 min-w-[5.25rem] items-center justify-center gap-1.5 rounded-full border border-white/70 px-3 text-xs font-black shadow-md backdrop-blur-sm transition ${isFavorite ? 'bg-rose-500 text-white hover:bg-rose-600' : 'bg-white/90 text-rose-500 hover:scale-105 hover:bg-rose-50'} ${isSavingFavorite ? 'cursor-not-allowed opacity-60' : ''}`}
          aria-label={isFavorite ? `Remove ${displayDish} from favorites` : `Save ${displayDish} to favorites`}
          aria-pressed={isFavorite}
          title={isFavorite ? 'Saved' : 'Save to favorites'}
        >
          <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
          <span>{isFavorite ? 'Saved' : 'Save'}</span>
        </button>
      ) : null}
    </div>
  );
}
