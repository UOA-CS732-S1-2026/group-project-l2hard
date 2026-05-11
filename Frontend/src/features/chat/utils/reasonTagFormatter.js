/**
 * File responsibility: Convert recommendation reasons into short UI tags.
 */
const REASON_TAG_MAPPINGS = [
  { keywords: ['delicious', 'tasty', 'flavorful', 'rich', 'authentic', 'fresh'], tag: 'Rich flavor' },
  { keywords: ['spicy', 'mild', 'balanced'], tag: 'Great taste' },
  { keywords: ['filling', 'satisfying', 'generous', 'large portion', 'hearty'], tag: 'Filling' },
  { keywords: ['light', 'healthy', 'fresh'], tag: 'Light & fresh' },
  { keywords: ['budget', 'affordable', 'cheap', 'value', 'inexpensive'], tag: 'Budget-friendly' },
  { keywords: ['premium', 'quality'], tag: 'Good value' },
  { keywords: ['quick', 'fast', 'speedy', 'convenient'], tag: 'Quick meal' },
  { keywords: ['easy', 'simple'], tag: 'Easy option' },
  { keywords: ['popular', 'favorite', 'recommended', 'best'], tag: 'Popular choice' },
  { keywords: ['student', 'university', 'campus'], tag: 'Student favorite' },
  { keywords: ['vegetarian', 'vegan'], tag: 'Plant-based' },
  { keywords: ['healthy', 'nutritious'], tag: 'Healthy choice' },
];

export const convertReasonToTags = (reason) => {
  if (!reason) return [];

  const reasonText = String(reason).toLowerCase();
  const tags = [];

  REASON_TAG_MAPPINGS.forEach((mapping) => {
    if (mapping.keywords.some((keyword) => reasonText.includes(keyword)) && !tags.includes(mapping.tag)) {
      tags.push(mapping.tag);
    }
  });

  if (tags.length === 0) {
    const positiveWords = reasonText
      .match(/\b\w{3,12}\b/g)
      ?.filter((word) => ['great', 'good', 'best', 'perfect', 'excellent', 'amazing', 'wonderful'].includes(word));
    if (positiveWords?.length) tags.push('Highly rated');
  }

  return (tags.length ? tags : ['Recommended']).slice(0, 4);
};
