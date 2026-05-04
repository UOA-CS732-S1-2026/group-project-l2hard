/**
 * File responsibility: Convert raw food price text into stable display-ready price info.
 */
export const parsePriceInfo = (priceText, { isComboTitle = false, restaurantCount = 0 } = {}) => {
  if (!priceText) return null;

  const str = String(priceText).trim();
  const likelyCombo = isComboTitle || restaurantCount > 1;
  const namedItemPattern = /([^:,\n]+?)\s*:\s*\$?(\d+(?:\.\d{2})?)/gi;
  const namedItems = [];
  let namedMatch;

  while ((namedMatch = namedItemPattern.exec(str)) !== null) {
    const name = namedMatch[1].trim();
    const price = parseFloat(namedMatch[2]);
    if (/^total$/i.test(name) || /^price$/i.test(name)) continue;
    namedItems.push({ name, price });
  }

  if (namedItems.length >= 2) {
    const item1Price = namedItems[0].price;
    const item2Price = namedItems[1].price;
    const totalPrice = parseFloat((item1Price + item2Price).toFixed(2));
    return {
      isCombo: true,
      items: namedItems,
      item1Price,
      item2Price,
      totalPrice,
      displayText: `${namedItems[0].name}: $${item1Price.toFixed(2)}, ${namedItems[1].name}: $${item2Price.toFixed(2)}, Total: $${totalPrice.toFixed(2)}`,
    };
  }

  const comboMatch = str.match(/\$?(\d+(?:\.\d{2})?)\s*\+\s*\$?(\d+(?:\.\d{2})?)\s*=\s*\$?(\d+(?:\.\d{2})?)/i);
  if (comboMatch) {
    const item1Price = parseFloat(comboMatch[1]);
    const item2Price = parseFloat(comboMatch[2]);
    const totalPrice = parseFloat((item1Price + item2Price).toFixed(2));
    return {
      isCombo: true,
      item1Price,
      item2Price,
      totalPrice,
      displayText: `$${item1Price.toFixed(2)} + $${item2Price.toFixed(2)} = $${totalPrice.toFixed(2)}`,
    };
  }

  const allNumbers = [...str.matchAll(/\$?(\d+(?:\.\d{2})?)/g)].map((match) => parseFloat(match[1]));
  if (/total/i.test(str) && allNumbers.length >= 2) {
    const item1Price = allNumbers[0];
    const item2Price = allNumbers[1];
    const totalPrice = parseFloat((item1Price + item2Price).toFixed(2));
    return {
      isCombo: true,
      item1Price,
      item2Price,
      totalPrice,
      displayText: `$${item1Price.toFixed(2)} + $${item2Price.toFixed(2)} = $${totalPrice.toFixed(2)}`,
    };
  }

  const singlePriceMatch = str.match(/\$?(\d+(?:\.\d{2})?)/);
  if (!singlePriceMatch) {
    return {
      isCombo: likelyCombo,
      item1Price: null,
      item2Price: null,
      totalPrice: null,
      hasIncompleteBreakdown: likelyCombo,
      displayText: likelyCombo ? 'Total unavailable' : 'Price unavailable',
    };
  }

  const totalPrice = parseFloat(singlePriceMatch[1]);
  if (likelyCombo) {
    return {
      isCombo: true,
      item1Price: null,
      item2Price: null,
      totalPrice,
      hasIncompleteBreakdown: true,
      displayText: `Total: $${totalPrice.toFixed(2)}`,
    };
  }

  return {
    isCombo: false,
    totalPrice,
    displayText: `$${totalPrice.toFixed(2)}`,
  };
};
