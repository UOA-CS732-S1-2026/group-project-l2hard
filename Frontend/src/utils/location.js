const GEOLOCATION_TIMEOUT_MS = 10000;
const GEOLOCATION_MAX_AGE_MS = 5 * 60 * 1000;

const GEOLOCATION_ERROR_MESSAGES = {
  1: 'Location permission was blocked. Enable location access for this site in Safari or browser settings.',
  2: 'Your location is unavailable right now. Please check GPS, Wi-Fi, or cellular signal.',
  3: 'Location request timed out. Try again when the signal is stronger.',
};

const INSECURE_CONTEXT_LOCATION_ERROR =
  'Location cannot run from this local HTTP address. Open Forkcast over HTTPS, or use localhost on the same device.';

const isInsecureBrowserContext = () =>
  typeof window !== 'undefined' &&
  window.isSecureContext === false &&
  window.location?.protocol !== 'https:' &&
  window.location?.hostname !== 'localhost' &&
  window.location?.hostname !== '127.0.0.1';

export const getBrowserLocation = () =>
  new Promise((resolve) => {
    if (isInsecureBrowserContext()) {
      resolve({
        location: null,
        error: INSECURE_CONTEXT_LOCATION_ERROR,
        code: 'INSECURE_CONTEXT',
      });
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        location: null,
        error: 'Geolocation is not supported by this browser.',
        code: 'UNSUPPORTED',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          error: null,
          code: null,
        });
      },
      (error) => {
        resolve({
          location: null,
          error: GEOLOCATION_ERROR_MESSAGES[error?.code] || error?.message || 'Location permission was not granted.',
          code: error?.code || 'UNKNOWN',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: GEOLOCATION_TIMEOUT_MS,
        maximumAge: GEOLOCATION_MAX_AGE_MS,
      }
    );
  });

export const isValidLocation = (location) => {
  const lat = Number(location?.lat);
  const lng = Number(location?.lng);

  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
};

const SAVED_LOCATION_KEY = 'forkcast_user_location';

export const saveBrowserLocation = (location) => {
  if (!isValidLocation(location) || typeof window === 'undefined') return;
  window.localStorage.setItem(SAVED_LOCATION_KEY, JSON.stringify(location));
};

export const loadSavedBrowserLocation = () => {
  if (typeof window === 'undefined') return null;

  try {
    const parsed = JSON.parse(window.localStorage.getItem(SAVED_LOCATION_KEY) || 'null');
    return isValidLocation(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
