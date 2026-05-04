/**
 * File responsibility: Load browser location for chat recommendations.
 */
import { useEffect, useState } from 'react';
import { getBrowserLocation, isValidLocation } from '../../../utils/location.js';

export const useUserLocation = () => {
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadUserLocation = async () => {
      const result = await getBrowserLocation();
      if (isMounted && isValidLocation(result.location)) setUserLocation(result.location);
    };

    loadUserLocation();
    return () => {
      isMounted = false;
    };
  }, []);

  return userLocation;
};
