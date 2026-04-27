export const findRecommendationMenus = (response, dataset) => {
  const byId = dataset.menuItemById || new Map();
  return (response.recommendations || [])
    .flatMap((recommendation) => {
      const rawId = String(recommendation.menu_id || '');
      if (!rawId) return [];
      if (rawId.startsWith('combo:')) {
        const [, foodId, drinkId] = rawId.split(':');
        return [byId.get(foodId), byId.get(drinkId)].filter(Boolean);
      }
      return [byId.get(rawId)].filter(Boolean);
    });
};

export const hasUnsupportedClaim = (text = '') =>
  /(healthy|high protein|best seller|spicy|popular|light option|convenient)/i.test(String(text));
