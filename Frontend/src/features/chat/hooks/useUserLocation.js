/**
 * File responsibility: Load the last approved browser location for chat recommendations.
 */
import { useMemo } from 'react';
import { loadSavedBrowserLocation } from '../../../utils/location.js';

export const useUserLocation = () =>
  useMemo(() => loadSavedBrowserLocation(), []);
