/**
 * File responsibility: Build stable keys for matching favorite menu items across pages.
 */

const normalizeKeyPart = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const buildFavoriteNameKey = ({ menuName, restaurantName } = {}) => {
  const normalizedMenuName = normalizeKeyPart(menuName);
  if (!normalizedMenuName) return '';

  return `${normalizedMenuName}::${normalizeKeyPart(restaurantName)}`;
};

export const getFavoriteMenuId = (favorite = {}) =>
  favorite?.menu?._id || favorite?.menuId || favorite?.id || '';

export const getFavoriteNameKey = (favorite = {}) =>
  buildFavoriteNameKey({
    menuName: favorite?.menu?.name || favorite?.menuName || favorite?.name,
    restaurantName: favorite?.menu?.restaurant?.name || favorite?.restaurantName,
  });

export const getOfferMenuId = (offer = {}) => offer?.menuId || offer?.id || '';

export const getOfferNameKey = (offer = {}) =>
  buildFavoriteNameKey({
    menuName: offer?.name || offer?.title || offer?.dish,
    restaurantName: offer?.restaurantName || offer?.restaurants?.[0]?.name,
  });

export const buildFavoriteLookup = (favorites = []) => {
  const menuIds = new Set();
  const nameKeys = new Set();

  favorites.forEach((favorite) => {
    const menuId = getFavoriteMenuId(favorite);
    const nameKey = getFavoriteNameKey(favorite);

    if (menuId) menuIds.add(String(menuId));
    if (nameKey) nameKeys.add(nameKey);
  });

  return { menuIds, nameKeys };
};

export const isOfferFavorited = (offer = {}, lookup = {}) => {
  const menuId = getOfferMenuId(offer);
  const nameKey = getOfferNameKey(offer);

  return Boolean(
    (menuId && lookup.menuIds?.has(String(menuId))) ||
      (nameKey && lookup.nameKeys?.has(nameKey))
  );
};
