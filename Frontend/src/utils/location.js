const GEOLOCATION_TIMEOUT_MS = 7000;
const GEOLOCATION_MAX_AGE_MS = 5 * 60 * 1000;

export const getBrowserLocation = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ location: null, error: 'Geolocation is not supported by this browser.' });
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
        });
      },
      (error) => {
        resolve({
          location: null,
          error: error?.message || 'Location permission was not granted.',
        });
      },
      {
        enableHighAccuracy: false,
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
