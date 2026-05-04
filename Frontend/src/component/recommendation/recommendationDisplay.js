/**
 * File responsibility: Format recommendation card display values.
 */
export const formatPrice = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return `$${amount.toFixed(2)}`;
};

export const getCardPriceText = (priceInfo) => {
  if (!priceInfo) return '';

  if (priceInfo.isCombo) {
    const firstPrice = formatPrice(priceInfo.item1Price);
    const secondPrice = formatPrice(priceInfo.item2Price);
    const totalPrice = formatPrice(priceInfo.totalPrice);

    if (firstPrice && secondPrice && totalPrice) return `${firstPrice} + ${secondPrice} = ${totalPrice}`;
    if (totalPrice) return `Total: ${totalPrice}`;
  }

  return formatPrice(priceInfo.totalPrice) || priceInfo.displayText || 'Price unavailable';
};

export const getWalkingTimeLabel = (distanceLabel, distanceMinutes) => {
  const minutes = Number(distanceMinutes);
  if (Number.isFinite(minutes) && minutes > 0) return `${Math.round(minutes)} min walk`;
  if (!distanceLabel) return '';

  const rawLabel = String(distanceLabel);
  const cleanedLabel = rawLabel
    .replace(/\s*[·•]\s*[\d.]+\s*k?m\b/gi, '')
    .replace(/\b[\d.]+\s*k?m\b/gi, '')
    .trim();

  return /\bmin\b/i.test(cleanedLabel) || !/\b[\d.]+\s*k?m\b/i.test(rawLabel) ? cleanedLabel : '';
};
