/**
 * File responsibility: Build Homepage quick-decision prompts for Chat navigation.
 */
import { buildSearchPrompt } from '../../chat/utils/chatSearchPrompt.js';

export const buildQuickDecisionPrompt = ({ prompt, category, cuisine, cuisineLabel, budget, distance, distanceLabel } = {}) =>
  buildSearchPrompt({ prompt, category, cuisine, cuisineLabel, budget, distance, distanceLabel });
