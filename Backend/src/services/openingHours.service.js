/**
 * File responsibility: Restaurant opening-hours helpers for Forkcast.
 *
 * Main responsibilities:
 * - Convert stored weekly openingHours into a runtime open/closed status.
 * - Keep recommendation filtering deterministic and timezone-safe.
 * - Support overnight ranges, e.g. 17:00 -> 00:00 or 18:00 -> 02:00.
 */

const DEFAULT_TIMEZONE = 'Pacific/Auckland';
const DAY_KEYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_DAY_TO_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEFAULT_MINIMUM_VISIT_MINUTES = Number(process.env.FORKCAST_MIN_VISIT_BUFFER_MINUTES || 10);

const pad = (value) => String(value).padStart(2, '0');

const parseTimeToMinutes = (value) => {
  if (!TIME_PATTERN.test(String(value || ''))) return null;
  const [hour, minute] = String(value).split(':').map(Number);
  return hour * 60 + minute;
};

const getZonedParts = (date = new Date(), timezone = DEFAULT_TIMEZONE) => {
  const formatter = new Intl.DateTimeFormat('en-NZ', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );

  const day = parts.weekday;
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);

  return {
    day,
    dayIndex: SHORT_DAY_TO_INDEX[day],
    minutesSinceMidnight: hour * 60 + minute,
    timeLabel: `${pad(hour)}:${pad(minute)}`,
  };
};

const normalizeSlot = (slot = {}) => {
  const day = String(slot.day || '').trim();
  const open = String(slot.open || '').trim();
  const close = String(slot.close || '').trim();
  const openMinutes = parseTimeToMinutes(open);
  const closeMinutes = parseTimeToMinutes(close);

  if (!day || openMinutes === null || closeMinutes === null) {
    return null;
  }

  return { day, open, close, openMinutes, closeMinutes };
};

const getSlotForDay = (openingHours = [], day) =>
  openingHours.map(normalizeSlot).find((slot) => slot?.day === day) || null;

const isWithinSlot = (slot, minutesSinceMidnight, { isPreviousDay = false } = {}) => {
  if (!slot) return false;

  const crossesMidnight = slot.closeMinutes <= slot.openMinutes;

  if (isPreviousDay) {
    return crossesMidnight && minutesSinceMidnight < slot.closeMinutes;
  }

  if (crossesMidnight) {
    return minutesSinceMidnight >= slot.openMinutes;
  }

  return minutesSinceMidnight >= slot.openMinutes && minutesSinceMidnight < slot.closeMinutes;
};

const getMinutesUntilClose = (slot, minutesSinceMidnight, { isPreviousDay = false } = {}) => {
  if (!slot) return null;
  const crossesMidnight = slot.closeMinutes <= slot.openMinutes;

  if (isPreviousDay) {
    return crossesMidnight ? Math.max(0, slot.closeMinutes - minutesSinceMidnight) : null;
  }

  if (crossesMidnight) {
    return Math.max(0, (24 * 60 - minutesSinceMidnight) + slot.closeMinutes);
  }

  return Math.max(0, slot.closeMinutes - minutesSinceMidnight);
};

const buildOpeningStatusForParts = ({ restaurant = {}, day, dayIndex, minutesSinceMidnight, timeLabel } = {}) => {
  const openingHours = Array.isArray(restaurant.openingHours) ? restaurant.openingHours : [];
  const previousDay = DAY_KEYS[(dayIndex + 6) % 7];
  const todaySlot = getSlotForDay(openingHours, day);
  const previousSlot = getSlotForDay(openingHours, previousDay);

  if (isWithinSlot(previousSlot, minutesSinceMidnight, { isPreviousDay: true })) {
    return {
      isOpenNow: true,
      status: 'open',
      day: previousDay,
      checkedAtLocalTime: timeLabel,
      open: previousSlot.open,
      close: previousSlot.close,
      closesAt: previousSlot.close,
      minutesUntilClose: getMinutesUntilClose(previousSlot, minutesSinceMidnight, { isPreviousDay: true }),
      source: 'previous_day_overnight',
    };
  }

  if (isWithinSlot(todaySlot, minutesSinceMidnight)) {
    return {
      isOpenNow: true,
      status: 'open',
      day,
      checkedAtLocalTime: timeLabel,
      open: todaySlot.open,
      close: todaySlot.close,
      closesAt: todaySlot.close,
      minutesUntilClose: getMinutesUntilClose(todaySlot, minutesSinceMidnight),
      source: 'today',
    };
  }

  return {
    isOpenNow: false,
    status: todaySlot ? 'closed_now' : 'closed_today',
    day,
    checkedAtLocalTime: timeLabel,
    open: todaySlot?.open || null,
    close: todaySlot?.close || null,
    closesAt: null,
    minutesUntilClose: null,
    source: todaySlot ? 'today_outside_hours' : 'no_hours_for_today',
  };
};

const parseClockLabelToMinutes = (value) => parseTimeToMinutes(value);

export const formatMinutesUntilClose = (minutes) => {
  const value = Number(minutes);
  if (!Number.isFinite(value)) return null;
  if (value < 60) return `${Math.max(0, Math.round(value))} min`;
  const hours = Math.floor(value / 60);
  const remainingMinutes = Math.round(value % 60);
  return remainingMinutes ? `${hours} hr ${remainingMinutes} min` : `${hours} hr`;
};

export const getRestaurantOpeningStatus = (restaurant = {}, { now = new Date(), timezone = DEFAULT_TIMEZONE } = {}) => {
  const parts = getZonedParts(now, timezone);
  return buildOpeningStatusForParts({ restaurant, ...parts });
};

export const getRestaurantOpeningStatusAtLocalTime = (restaurant = {}, { time = null, now = new Date(), timezone = DEFAULT_TIMEZONE } = {}) => {
  const targetMinutes = parseClockLabelToMinutes(time);
  const parts = getZonedParts(now, timezone);

  if (targetMinutes === null) {
    return getRestaurantOpeningStatus(restaurant, { now, timezone });
  }

  return buildOpeningStatusForParts({
    restaurant,
    day: parts.day,
    dayIndex: parts.dayIndex,
    minutesSinceMidnight: targetMinutes,
    timeLabel: time,
  });
};

export const attachOpeningStatus = (restaurant = {}, options = {}) => {
  const openingStatus = getRestaurantOpeningStatus(restaurant, options);
  return {
    ...restaurant,
    openingStatus,
    isOpenNow: openingStatus.isOpenNow,
    opensTodayAt: openingStatus.open,
    closesTodayAt: openingStatus.close,
    minutesUntilClose: openingStatus.minutesUntilClose ?? null,
  };
};

export const getOpenOnArrivalStatus = ({
  restaurant = {},
  travelMinutes = null,
  minimumVisitMinutes = DEFAULT_MINIMUM_VISIT_MINUTES,
  now = new Date(),
  timezone = DEFAULT_TIMEZONE,
} = {}) => {
  const openingStatus = restaurant.openingStatus || getRestaurantOpeningStatus(restaurant, { now, timezone });
  const minutesUntilClose = Number(openingStatus.minutesUntilClose);
  const travel = Number(travelMinutes);
  const buffer = Number.isFinite(Number(minimumVisitMinutes))
    ? Math.max(0, Number(minimumVisitMinutes))
    : DEFAULT_MINIMUM_VISIT_MINUTES;

  if (openingStatus.isOpenNow !== true) {
    return {
      isOpenOnArrival: false,
      reason: 'closed_now',
      travelMinutes: Number.isFinite(travel) ? travel : null,
      minimumVisitMinutes: buffer,
      minutesUntilClose: Number.isFinite(minutesUntilClose) ? minutesUntilClose : null,
    };
  }

  if (!Number.isFinite(minutesUntilClose)) {
    return {
      isOpenOnArrival: true,
      reason: 'open_close_time_unknown',
      travelMinutes: Number.isFinite(travel) ? travel : null,
      minimumVisitMinutes: buffer,
      minutesUntilClose: null,
    };
  }

  if (!Number.isFinite(travel)) {
    return {
      isOpenOnArrival: true,
      reason: 'open_travel_time_unknown',
      travelMinutes: null,
      minimumVisitMinutes: buffer,
      minutesUntilClose,
    };
  }

  const requiredMinutes = travel + buffer;
  const isOpenOnArrival = minutesUntilClose >= requiredMinutes;

  return {
    isOpenOnArrival,
    reason: isOpenOnArrival ? 'open_long_enough' : 'closes_too_soon',
    travelMinutes: travel,
    minimumVisitMinutes: buffer,
    requiredMinutes,
    minutesUntilClose,
  };
};

export const attachOpenOnArrivalStatus = (item = {}, options = {}) => {
  const travelMinutes = options.travelMinutes ?? item.distanceMinutes ?? item.distanceInfo?.distanceMinutes ?? null;
  const status = getOpenOnArrivalStatus({ restaurant: item, ...options, travelMinutes });
  return {
    ...item,
    openOnArrivalStatus: status,
    isOpenOnArrival: status.isOpenOnArrival,
    minutesUntilClose: status.minutesUntilClose ?? item.minutesUntilClose ?? null,
  };
};

export const isSafelyOpenOnArrival = (item = {}, options = {}) => {
  if (String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() === 'false') return true;
  return getOpenOnArrivalStatus({ restaurant: item, travelMinutes: item.distanceMinutes ?? null, ...options }).isOpenOnArrival === true;
};

export const hasCompleteOpeningHours = (restaurant = {}) => {
  const slots = Array.isArray(restaurant.openingHours) ? restaurant.openingHours : [];
  return slots.every((slot) => {
    const open = String(slot.open || '').trim();
    const close = String(slot.close || '').trim();
    if (!open && !close) return true;
    return TIME_PATTERN.test(open) && TIME_PATTERN.test(close);
  });
};
