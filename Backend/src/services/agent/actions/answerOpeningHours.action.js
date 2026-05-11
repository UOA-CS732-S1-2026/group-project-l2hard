import { buildDistanceInfo } from '../../location.service.js';
import {
  formatMinutesUntilClose,
  getOpenOnArrivalStatus,
  getRestaurantOpeningStatus,
  getRestaurantOpeningStatusAtLocalTime,
} from '../../openingHours.service.js';

const DEFAULT_MINIMUM_VISIT_MINUTES = Number(process.env.FORKCAST_MIN_VISIT_BUFFER_MINUTES || 10);
const OPEN_ONLY_ENABLED = String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() !== 'false';

const normalizeText = (value = '') => String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const toArray = (value) => Array.isArray(value) ? value : [];

const formatTime = (value) => value || 'unknown time';
const hasTargetOpeningTime = (query = {}) => Boolean(query.targetOpeningTime || query.openAfterTime);
const getTargetOpeningTime = (query = {}) => query.targetOpeningTime || query.openAfterTime || null;
const getPreviousRecommendations = (messages = []) => {
  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  if (latestUserMessage?.referencedRecommendation) return [latestUserMessage.referencedRecommendation];

  const previousAssistantMessage = [...messages]
    .reverse()
    .find((message) =>
      (message.role === 'assistant' || message.role === 'model') &&
      Array.isArray(message.structuredContent?.recommendations) &&
      message.structuredContent.recommendations.length
    );

  return previousAssistantMessage?.structuredContent?.recommendations || [];
};

const getRecommendationRestaurantNames = (recommendations = []) => {
  const names = recommendations.flatMap((recommendation) => [
    recommendation.restaurantName,
    recommendation.restaurant_name,
    ...toArray(recommendation.restaurants).map((restaurant) => restaurant?.name),
    ...toArray(recommendation.items).flatMap((item) => [
      item?.restaurantName,
      item?.restaurant_name,
      ...toArray(item?.restaurants).map((restaurant) => restaurant?.name),
    ]),
  ])
    .filter(Boolean)
    .flatMap((name) => String(name).split(/\s+\+\s+/))
    .map((name) => name.trim())
    .filter(Boolean);

  return [...new Set(names)];
};

const filterRestaurantsToPreviousRecommendations = (restaurants = [], messages = []) => {
  const targetNames = getRecommendationRestaurantNames(getPreviousRecommendations(messages));
  if (!targetNames.length) return { restaurants, scoped: false, targetNames: [] };

  const targetNameSet = new Set(targetNames.map(normalizeText));
  const scopedRestaurants = restaurants.filter((restaurant) => targetNameSet.has(normalizeText(restaurant.name)));
  return {
    restaurants: scopedRestaurants.length ? scopedRestaurants : restaurants,
    scoped: scopedRestaurants.length > 0,
    targetNames,
  };
};

const filterRestaurantsToQueryMatches = (restaurants = [], query = {}) => {
  const targetIds = new Set(toArray(query.restaurantMatches).map((match) => String(match.id)).filter(Boolean));
  const targetNames = toArray(query.restaurantMatches).map((match) => match.name).filter(Boolean);
  if (!targetIds.size && !targetNames.length) return { restaurants, scoped: false, targetNames: [] };

  const targetNameSet = new Set(targetNames.map(normalizeText));
  const scopedRestaurants = restaurants.filter((restaurant) =>
    targetIds.has(String(restaurant._id)) || targetNameSet.has(normalizeText(restaurant.name))
  );

  return {
    restaurants: scopedRestaurants.length ? scopedRestaurants : restaurants,
    scoped: scopedRestaurants.length > 0,
    targetNames,
  };
};

const formatOpeningIntentLabel = (query = {}) => {
  const targetTime = getTargetOpeningTime(query);
  if (!targetTime) return 'now';
  if (query.openingTimeDetails?.mode === 'after' || query.openAfterTime) return `after ${targetTime}`;
  return `at ${targetTime}`;
};
const formatDistance = (distanceInfo = {}) => {
  if (distanceInfo.distanceMinutes == null) return 'distance unknown';
  return `${distanceInfo.distanceMinutes} min walk`;
};

const wantsClosedRows = (query = {}) =>
  /\b(?:which|what|who|any|list|show|are)\b.*\b(?:closed|shut)\b|\b(?:closed|shut)\b.*\b(?:now|currently|today|tonight)\b/i
    .test(String(query.raw || query.normalized || ''));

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

const hasSpecificOpeningFilter = (query = {}) =>
  Boolean(
    query.hasRestaurantTarget ||
    query.restaurantMatches?.length ||
    query.cuisines?.length ||
    query.requestedFoods?.length ||
    query.requestedDishTerms?.length ||
    query.requestedExactDishTerms?.length ||
    query.requestedDrinks?.length
  );

const buildStatusRows = ({ restaurants = [], query = {}, userLocation = null, now = new Date(), timezone = 'Pacific/Auckland' }) => {
  const explicitMatches = getExplicitRestaurantMatches(restaurants, query);
  const sourceRestaurants = explicitMatches.length ? explicitMatches : restaurants;

  return sourceRestaurants
  .filter((restaurant) => restaurantMatchesQuery(restaurant, query))
  .map((restaurant) => {
    const targetTime = getTargetOpeningTime(query);
    const openingStatus = targetTime
      ? getRestaurantOpeningStatusAtLocalTime(restaurant, { time: targetTime, now, timezone })
      : getRestaurantOpeningStatus(restaurant, { now, timezone });
    const distanceInfo = buildDistanceInfo({ userLocation, restaurant });
    const travelMinutes = query.maxWalkingMinutes ?? distanceInfo.distanceMinutes ?? null;
    const arrivalStatus = targetTime
      ? {
        isOpenOnArrival: openingStatus.isOpenNow === true,
        reason: openingStatus.isOpenNow ? 'open_at_target_time' : 'closed_at_target_time',
        travelMinutes: Number.isFinite(Number(travelMinutes)) ? Number(travelMinutes) : null,
        minimumVisitMinutes: DEFAULT_MINIMUM_VISIT_MINUTES,
        minutesUntilClose: openingStatus.minutesUntilClose ?? null,
      }
      : getOpenOnArrivalStatus({
        restaurant: { ...restaurant, openingStatus },
        travelMinutes,
        minimumVisitMinutes: DEFAULT_MINIMUM_VISIT_MINUTES,
        now,
        timezone,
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

const formatClosedRow = (row, { targetMode = false } = {}) => {
  const todayHours = row.opensAt && row.openingStatus?.close
    ? `today's listed hours are ${row.opensAt}-${row.openingStatus.close}`
    : 'no valid hours for today';
  return targetMode
    ? `- ${row.name}: not listed open at that time; ${todayHours}.`
    : `- ${row.name}: closed now; ${todayHours}.`;
};

const buildOpeningReply = ({
  rows = [],
  query = {},
  userLocation = null,
  scopedToPreviousRecommendations = false,
  scopedToRestaurantTarget = false,
  targetRestaurantNames = [],
} = {}) => {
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
  const closedIntent = wantsClosedRows(query);

  const currentTime = rows.find((row) => row.openingStatus?.checkedAtLocalTime)?.openingStatus?.checkedAtLocalTime || null;
  const travelContext = hasTargetOpeningTime(query)
    ? (userLocation
      ? 'I ranked the open options by walking distance when distance data was available.'
      : 'Add your location for stronger walking-distance ranking.')
    : query.maxWalkingMinutes != null
      ? `I treated your ${query.maxWalkingMinutes} min window as the travel limit and kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer.`
      : userLocation
        ? `I used your location and kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer before closing.`
        : `I kept a ${DEFAULT_MINIMUM_VISIT_MINUTES} min safety buffer before closing. Add your location for stronger arrival checks.`;

  const lines = [];
  const intentLabel = formatOpeningIntentLabel(query);
  if (scopedToPreviousRecommendations) {
    lines.push(currentTime
      ? `Checked Auckland opening hours for the previous recommendation today.`
      : 'Checked the previous recommendation against Auckland opening hours.');
  } else if (scopedToRestaurantTarget && targetRestaurantNames.length) {
    lines.push(currentTime
      ? `Checked Auckland opening hours for ${targetRestaurantNames.join(', ')} today.`
      : `Checked ${targetRestaurantNames.join(', ')} against Auckland opening hours.`);
  } else {
    lines.push(currentTime ? `Checked Auckland opening hours for ${intentLabel} today.` : 'Checked against Auckland opening hours.');
  }

  if (closedIntent) {
    if (closedRows.length) {
      lines.push(hasTargetOpeningTime(query) ? `Not open ${intentLabel}:` : 'Closed now:');
      lines.push(...closedRows.slice(0, 8).map((row) => formatClosedRow(row, { targetMode: hasTargetOpeningTime(query) })));
      const hiddenClosedCount = Math.max(0, closedRows.length - 8);
      if (hiddenClosedCount > 0) {
        lines.push(`There are ${hiddenClosedCount} more closed places not shown.`);
      }
    } else {
      lines.push('I do not see any matching places marked closed in the current data.');
    }
  } else if (safeRows.length) {
    lines.push(`${hasTargetOpeningTime(query) ? `Open ${intentLabel}` : 'Safe to go now'}${OPEN_ONLY_ENABLED && !hasTargetOpeningTime(query) && !scopedToRestaurantTarget ? ' and eligible for recommendations' : ''}:`);
    lines.push(...safeRows.slice(0, 3).map(formatOpenRow));
    const hiddenSafeCount = Math.max(0, safeRows.length - 3);
    if (hiddenSafeCount > 0) {
      lines.push(`There are ${hiddenSafeCount} more open options not shown.`);
    }
  } else if (scopedToRestaurantTarget && closedRows.length) {
    const targetMode = hasTargetOpeningTime(query);
    lines.push(targetMode ? `Not open ${intentLabel}:` : 'Closed now:');
    lines.push(...closedRows.slice(0, 3).map((row) => formatClosedRow(row, { targetMode })));
  } else {
    lines.push('I cannot find a shop that is safely open long enough from the current data.');
  }

  if (!closedIntent && !hasTargetOpeningTime(query) && closingTooSoonRows.length) {
    lines.push('Open now, but too risky because they close soon:');
    lines.push(...closingTooSoonRows.slice(0, 2).map(formatOpenRow));
  }

  if (!closedIntent && closedRows.length && !(scopedToRestaurantTarget && !safeRows.length)) {
    const targetMode = hasTargetOpeningTime(query);
    lines.push(targetMode ? `Not open ${intentLabel}:` : 'Closed now:');
    lines.push(...closedRows.slice(0, 3).map((row) => formatClosedRow(row, { targetMode })));
  }

  lines.push(travelContext);

  return lines.join('\n');
};

export async function execute(context = {}, plan = {}) {
  const query = plan.query || {};
  const allRestaurants = toArray(context.dataset?.availableRestaurants);
  const queryRestaurantScope = filterRestaurantsToQueryMatches(allRestaurants, query);
  const restaurantScope = queryRestaurantScope.scoped
    ? queryRestaurantScope
    : filterRestaurantsToPreviousRecommendations(allRestaurants, context.messages || []);
  const scopedToPreviousRecommendations = !queryRestaurantScope.scoped && restaurantScope.scoped;
  const restaurants = restaurantScope.restaurants;
  const rows = buildStatusRows({
    restaurants,
    query,
    userLocation: context.userLocation || null,
    now: context.now || new Date(),
    timezone: context.timezone || 'Pacific/Auckland',
  });

  if (rows.length === 0 && hasSpecificOpeningFilter(query)) {
    return {
      response: {
        reply_text: 'I could not find a matching restaurant with reliable opening hours for that request.',
        recommendations: [],
        follow_up_question: 'Do you want me to show similar open options nearby?',
      },
      evalArtifacts: {
        query,
        topMenuCandidates: [],
        comboCandidate: null,
        providerUsed: false,
      },
      actionMeta: {
        actionType: plan.actionType,
        dispatchedByRegistry: true,
        source: 'opening_hours_status',
        toolsInvoked: [],
        scopedToPreviousRecommendations,
        scopedToQueryRestaurant: queryRestaurantScope.scoped,
        scopedRestaurantNames: restaurantScope.scoped ? restaurantScope.targetNames : [],
        safeOpenRestaurantIds: [],
        riskyOpenRestaurantIds: [],
        closedRestaurantIds: [],
      },
    };
  }

  const reply = buildOpeningReply({
    rows,
    query,
    userLocation: context.userLocation || null,
    scopedToPreviousRecommendations,
    scopedToRestaurantTarget: queryRestaurantScope.scoped,
    targetRestaurantNames: queryRestaurantScope.scoped ? queryRestaurantScope.targetNames : [],
  });

  return {
    response: {
      reply_text: reply,
      recommendations: [],
      follow_up_question: rows.some((row) => row.isSafeToVisit)
        ? 'Want me to recommend food only from those open places?'
        : 'Want me to check a different food type, time, or walking window?',
    },
    evalArtifacts: {
      query,
      topMenuCandidates: [],
      comboCandidate: null,
      providerUsed: false,
    },
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      source: 'opening_hours_status',
      toolsInvoked: [],
      scopedToPreviousRecommendations,
      scopedToQueryRestaurant: queryRestaurantScope.scoped,
      scopedRestaurantNames: restaurantScope.scoped ? restaurantScope.targetNames : [],
      safeOpenRestaurantIds: rows.filter((row) => row.isSafeToVisit).map((row) => row.id),
      riskyOpenRestaurantIds: rows.filter((row) => row.isOpenNow && !row.isSafeToVisit).map((row) => row.id),
      closedRestaurantIds: rows.filter((row) => !row.isOpenNow).map((row) => row.id),
    },
  };
}
