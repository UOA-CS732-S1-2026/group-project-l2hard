const EARTH_RADIUS_METERS = 6371000;
const DEFAULT_WALKING_SPEED_KMH = 4.8;

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const normalizeUserLocation = (value = {}) => {
  const lat = toNumber(value.lat ?? value.latitude);
  const lng = toNumber(value.lng ?? value.longitude);

  if (lat === null || lng === null) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return { lat, lng };
};

export const parseUserLocationFromRequest = (req = {}) => {
  const fromBody = normalizeUserLocation(req.body?.userLocation || {});
  if (fromBody) return fromBody;

  return normalizeUserLocation({
    lat: req.query?.lat ?? req.query?.latitude,
    lng: req.query?.lng ?? req.query?.longitude,
  });
};

export const getRestaurantGeoPoint = (restaurant = {}) => {
  const geo = restaurant?.location?.geo || restaurant?.restaurantGeo || restaurant?.geo;

  if (Array.isArray(geo?.coordinates) && geo.coordinates.length === 2) {
    const lng = toNumber(geo.coordinates[0]);
    const lat = toNumber(geo.coordinates[1]);
    if (lat !== null && lng !== null) return { lat, lng };
  }

  const lat = toNumber(geo?.lat ?? restaurant?.location?.lat ?? restaurant?.lat);
  const lng = toNumber(geo?.lng ?? geo?.lon ?? restaurant?.location?.lng ?? restaurant?.lng);

  if (lat === null || lng === null) return null;
  return { lat, lng };
};

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export const calculateDistanceMeters = (from, to) => {
  const start = normalizeUserLocation(from);
  const end = normalizeUserLocation(to);

  if (!start || !end) return null;

  const dLat = toRadians(end.lat - start.lat);
  const dLng = toRadians(end.lng - start.lng);
  const lat1 = toRadians(start.lat);
  const lat2 = toRadians(end.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
};

export const estimateWalkingMinutes = (distanceMeters, walkingSpeedKmh = DEFAULT_WALKING_SPEED_KMH) => {
  const meters = toNumber(distanceMeters);
  const speed = toNumber(walkingSpeedKmh) || DEFAULT_WALKING_SPEED_KMH;

  if (meters === null || meters < 0) return null;

  const minutes = meters / ((speed * 1000) / 60);
  return Math.max(1, Math.round(minutes));
};

export const buildDistanceInfo = ({ userLocation, restaurant, fallbackCampusDistance = true } = {}) => {
  const restaurantPoint = getRestaurantGeoPoint(restaurant);

  if (userLocation && restaurantPoint) {
    const meters = calculateDistanceMeters(userLocation, restaurantPoint);
    const km = meters === null ? null : Number((meters / 1000).toFixed(2));
    const walkingMinutes = estimateWalkingMinutes(meters);

    if (meters !== null && walkingMinutes !== null) {
      return {
        source: 'user_gps',
        distanceMeters: Math.round(meters),
        distanceKm: km,
        distanceMinutes: walkingMinutes,
        distanceLabel: `${walkingMinutes} min walk · ${km} km from you`,
      };
    }
  }

  if (fallbackCampusDistance) {
    // distanceFromCampus is stored in kilometres in restaurantGeoUpdates.js and restaurant.json.
    const campusDistanceKm = toNumber(restaurant?.location?.distanceFromCampus ?? restaurant?.distanceFromCampus);
    if (campusDistanceKm !== null) {
      const campusDistanceMeters = campusDistanceKm * 1000;
      const walkingMinutes = estimateWalkingMinutes(campusDistanceMeters);
      const roundedKm = Number(campusDistanceKm.toFixed(2));

      return {
        source: 'campus_fallback',
        distanceMeters: Math.round(campusDistanceMeters),
        distanceKm: roundedKm,
        distanceMinutes: walkingMinutes,
        distanceLabel: `${walkingMinutes} min walk · ${roundedKm} km from campus`,
      };
    }
  }

  return {
    source: 'unknown',
    distanceMeters: null,
    distanceKm: null,
    distanceMinutes: null,
    distanceLabel: 'Distance unknown',
  };
};

export const attachDistanceInfo = (item = {}, { userLocation, restaurant = item } = {}) => {
  const distanceInfo = buildDistanceInfo({ userLocation, restaurant });

  return {
    ...item,
    ...distanceInfo,
    distanceInfo,
  };
};

export const getDistanceRankingScore = (item = {}, query = {}) => {
  const distanceMinutes = toNumber(item.distanceMinutes);
  const maxWalkingMinutes = toNumber(query.maxWalkingMinutes);
  const wantsNearby = Boolean(query.wantsNearby || maxWalkingMinutes !== null);

  if (distanceMinutes === null) return 0;

  if (maxWalkingMinutes !== null) {
    if (distanceMinutes <= maxWalkingMinutes) {
      return 5 - Math.min(2, distanceMinutes / Math.max(1, maxWalkingMinutes));
    }

    const overBy = distanceMinutes - maxWalkingMinutes;
    return -8 - Math.min(12, overBy * 1.5);
  }

  if (wantsNearby) return 3 - Math.min(3, distanceMinutes / 5);

  return 1.5 - Math.min(1.5, distanceMinutes / 12);
};
