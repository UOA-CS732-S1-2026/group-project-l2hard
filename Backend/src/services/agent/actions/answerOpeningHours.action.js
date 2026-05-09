import { buildDistanceInfo } from '../../location.service.js';
import {
  formatMinutesUntilClose,
  getOpenOnArrivalStatus,
  getRestaurantOpeningStatus,
} from '../../openingHours.service.js';

const DEFAULT_MINIMUM_VISIT_MINUTES = Number(process.env.FORKCAST_MIN_VISIT_BUFFER_MINUTES || 10);
const OPEN_ONLY_ENABLED = String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() !== 'false';

const normalizeText = (value = '') => String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const toArray = (value) => Array.isArray(value) ? value : [];

const formatTime = (value) => value || 'unknown time';
const formatDistance = (distanceInfo = {}) => {
  if (distanceInfo.distanceMinutes == null) return 'distance unknown';
  return `${distanceInfo.distanceMinutes} min walk`;
};

const STATUS_STOP_WORDS = new Set(['does', 'any', 'shop', 'shops', 'restaurant', 'restaurants', 'store', 'stores', 'place', 'places', 'open', 'opened', 'close', 'closes', 'closed', 'closing', 'now', 'currently', 'today', 'tonight', 'what', 'time', 'when', 'is', 'are', 'the', 'a', 'an', 'still', 'near', 'me']);

const getRestaurantText = (restaurant = {}) => normalizeText([
  restaurant.name,
  ...(restaurant.cuisineTypes || []),
  ...(restaurant.derivedCuisineTypes || []),
  ...(restaurant.derivedFoodTypes || []),
  restaurant.location?.address,
].filter(Boolean).join(' '));

const getExplicitRestaurantMatches = (restaurants = [], query = {}) => {
  const rawTokens = normalizeText(query.raw || '')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STATUS_STOP_WORDS.has(token));

  if (!rawTokens.length) return [];

  return restaurants.filter((restaurant) => {
    const nameText = normalizeText(restaurant.name || '');
    return rawTokens.every((token) => nameText.includes(token));
  });
};

const restaurantMatchesQuery = (restaurant = {}, query = {}) => {
  const wantedTerms = [
    ...(query.cuisines || []),
    ...(query.requestedFoods || []),
    ...(query.requestedDrinks || []),
    ...(query.requestedDishTerms || []),
    ...(query.modifiers || []),
  ].map(normalizeText).filter(Boolean);

  if (!wantedTerms.length) return true;
  const text = getRestaurantText(restaurant);
  return wantedTerms.some((term) => text.includes(term.replace(/_/g, ' ')) || text.includes(term));
};

const buildStatusRows = ({ restaurants = [], query = {}, userLocation = null }) => {
  const explicitMatches = getExplicitRestaurantMatches(restaurants, query);
  const sourceRestaurants = explicitMatches.length ? explicitMatches : restaurants;

  return sourceRestaurants
  .filter((restaurant) => restaurantMatchesQuery(restaurant, query))
  .map((restaurant) => {
    const openingStatus = restaurant.openingStatus || getRestaurantOpeningStatus(restaurant);
    const distanceInfo = buildDistanceInfo({ userLocation, restaurant });
    const travelMinutes = query.maxWalkingMinutes ?? distanceInfo.distanceMinutes ?? null;
    const arrivalStatus = getOpenOnArrivalStatus({
      restaurant: { ...restaurant, openingStatus },
      travelMinutes,
      minimumVisitMinutes: DEFAULT_MINIMUM_VISIT_MINUTES,
    });

    return {
      id: String(restaurant._id),
      name: restaurant.name,
      mapUrl: restaurant.location?.googleMapsUrl || null,
      openingStatus,
      distanceInfo,
      arrivalStatus,
      isOpenNow: openingStatus.isOpenNow === true,
      isSafeToVisit: arrivalStatus.isOpenOnArrival === true,
      closesAt: openingStatus.closesAt || openingStatus.close || null,
      opensAt: openingStatus.open || null,
      minutesUntilClose: arrivalStatus.minutesUntilClose ?? openingStatus.minutesUntilClose ?? null,
    };
  });
};

const formatOpenRow = (row) => {
  const closeText = row.closesAt ? `closes at ${formatTime(row.closesAt)}` : 'close time unknown';
  const leftText = formatMinutesUntilClose(row.minutesUntilClose);
  const distanceText = formatDistance(row.distanceInfo);
  const suffix = leftText ? `, about ${leftText} left` : '';
  return `- ${row.name}: ${closeText}${suffix}; ${distanceText}.`;
};

const formatClosedRow = (row) => {
  const todayHours = row.opensAt && row.openingStatus?.close
    ? `today's listed hours are ${row.opensAt}-${row.openingStatus.close}`
    : 'no valid hours for today';
  return `- ${row.name}: closed now; ${todayHours}.`;
};

const buildOpeningReply = ({ rows = [], query = {}, userLocation = null } = {}) => {
  const safeRows = rows
    .filter((row) => row.isSafeToVisit)
    .sort((a, b) => {
      const distanceA = Number.isFinite(Number(a.distanceInfo.distanceMinutes)) ? Number(a.distanceInfo.distanceMinutes) : 999;
      const closeA = Number.isFinite(Number(a.minutesUntilClose)) ? Number(a.minutesUntilClose) : 9999;
      const distanceB = Number.isFinite(Number(b.distanceInfo.distanceMinutes)) ? Number(b.distanceInfo.distanceMinutes) : 999;
      const closeB = Number.isFinite(Number(b.minutesUntilClose)) ? Number(b.minutesUntilClose) : 9999;
      return distanceA - distanceB || closeB - closeA;
    });
  const closingTooSoonRows = rows
    .filter((row) => row.isOpenNow && !row.isSafeToVisit)
    .sort((a, b) => Number(a.minutesUntilClose ?? 9999) - Number(b.minutesUntilClose ?? 9999));
  const closedRows = rows
    .filter((row) => !row.isOpenNow)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));

  const currentTime = rows.find((row) => row.openingStatus?.checkedAtLocalTime)?.openingStatus?.checkedAtLocalTime || null;
  const travelContext = query.maxWalkingMinutes != null
    ? `I treated your ${query.maxWalkingMinutes} min window as the travel limit and kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer.`
    : userLocation
      ? `I used your location and kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer before closing.`
      : `I kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer before closing. Add your location for stronger arrival checks.`;

  const lines = [];
  lines.push(currentTime ? `Checked against Auckland time around ${currentTime}.` : 'Checked against Auckland opening hours.');

  if (safeRows.length) {
    lines.push(`Safe to go now${OPEN_ONLY_ENABLED ? ' and eligible for recommendations' : ''}:`);
    lines.push(...safeRows.slice(0, 6).map(formatOpenRow));
  } else {
    lines.push('I cannot find a shop that is safely open long enough from the current data.');
  }

  if (closingTooSoonRows.length) {
    lines.push('Open now, but too risky because they close soon:');
    lines.push(...closingTooSoonRows.slice(0, 5).map(formatOpenRow));
  }

  if (closedRows.length) {
    lines.push('Closed now:');
    lines.push(...closedRows.slice(0, 6).map(formatClosedRow));
  }

  lines.push(travelContext);

  return lines.join('\n');
};

export async function execute(context = {}, plan = {}) {
  const restaurants = toArray(context.dataset?.availableRestaurants);
  const rows = buildStatusRows({ restaurants, query: plan.query || {}, userLocation: context.userLocation || null });
  const reply = buildOpeningReply({ rows, query: plan.query || {}, userLocation: context.userLocation || null });

  return {
    response: {
      reply_text: reply,
      recommendations: [],
      follow_up_question: rows.some((row) => row.isSafeToVisit)
        ? 'Want me to recommend food only from those safe-to-visit open places?'
        : 'Want me to check a different food type or a longer walking window?',
    },
    evalArtifacts: {
      query: plan.query,
      topMenuCandidates: [],
      comboCandidate: null,
      providerUsed: false,
    },
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      source: 'opening_hours_status',
      toolsInvoked: [],
      safeOpenRestaurantIds: rows.filter((row) => row.isSafeToVisit).map((row) => row.id),
      riskyOpenRestaurantIds: rows.filter((row) => row.isOpenNow && !row.isSafeToVisit).map((row) => row.id),
      closedRestaurantIds: rows.filter((row) => !row.isOpenNow).map((row) => row.id),
    },
  };
}
