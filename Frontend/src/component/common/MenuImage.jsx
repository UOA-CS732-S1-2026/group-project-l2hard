import { useEffect, useMemo, useState } from 'react';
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
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [candidates]);

  const currentSrc = candidates[candidateIndex] || fallbackSrc;

  return (
    <img
      src={currentSrc}
      alt={alt || 'Menu item'}
      onError={() => {
        setCandidateIndex((current) => {
          const nextIndex = current + 1;
          return nextIndex < candidates.length ? nextIndex : current;
        });
      }}
      className={className}
    />
  );
}
