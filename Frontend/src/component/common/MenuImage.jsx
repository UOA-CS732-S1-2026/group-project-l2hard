import { useMemo, useState } from 'react';
import { FOOD_CARD_BACKGROUND_SRC } from '../../constants/foodCard.js';

const IMAGE_EXTENSIONS = ['webp', 'png', 'jpg', 'jpeg'];

const getImageGroupKeyFromUrl = (url = '') => {
  const match = String(url || '').match(/\/menu-images\/([^/.]+)\.(?:webp|png|jpe?g)$/i);
  return match?.[1] || null;
};

const buildImageCandidates = ({ imageGroupKey, src }) => {
  const key = imageGroupKey || getImageGroupKeyFromUrl(src);
  const candidates = [];

  if (key) {
    IMAGE_EXTENSIONS.forEach((extension) => {
      candidates.push(`/menu-images/${key}.${extension}`);
    });
  }

  if (src && !candidates.includes(src)) {
    candidates.push(src);
  }

  candidates.push(FOOD_CARD_BACKGROUND_SRC);

  return [...new Set(candidates.filter(Boolean))];
};

export default function MenuImage({
  src,
  imageGroupKey,
  alt,
  className = '',
  fallbackSrc = FOOD_CARD_BACKGROUND_SRC,
}) {
  const candidates = useMemo(
    () => buildImageCandidates({ imageGroupKey, src }),
    [imageGroupKey, src]
  );
  const candidateKey = candidates.join('|');
  const [fallbackState, setFallbackState] = useState({ key: candidateKey, index: 0 });
  const candidateIndex = fallbackState.key === candidateKey ? fallbackState.index : 0;
  const currentSrc = candidates[candidateIndex] || fallbackSrc;

  return (
    <img
      src={currentSrc}
      alt={alt ?? ''}
      onError={() => {
        setFallbackState((current) => {
          const currentIndex = current.key === candidateKey ? current.index : 0;
          const nextIndex = currentIndex + 1;
          return {
            key: candidateKey,
            index: nextIndex < candidates.length ? nextIndex : currentIndex,
          };
        });
      }}
      className={className}
    />
  );
}
