import { ACTION_TYPES } from './actionTypes.js';
import { execute as acknowledgeMessage } from './acknowledgeMessage.action.js';
import { execute as answerDatasetCount } from './answerDatasetCount.action.js';
import { execute as answerOpeningHours } from './answerOpeningHours.action.js';
import { execute as askClarification } from './clarification.action.js';
import { execute as compareOptions } from './compareOptions.action.js';
import { execute as explainRecommendation } from './explainRecommendation.action.js';
import { execute as fallbackResponse } from './fallback.action.js';
import { execute as handleCorrection } from './handleCorrection.action.js';
import { execute as recommendCombo } from './recommendCombo.action.js';
import { execute as recommendDrink } from './recommendDrink.action.js';
import { execute as recommendFood } from './recommendFood.action.js';

const handlers = new Map();

export const registerAction = (actionType, handler) => {
  if (!actionType || typeof handler !== 'function') {
    throw new Error('registerAction requires an actionType and handler function.');
  }
  handlers.set(actionType, handler);
};

export const getActionHandler = (actionType) => handlers.get(actionType) || null;

export const listActionTypes = () => Object.values(ACTION_TYPES);

export const hasActionHandler = (actionType) => handlers.has(actionType);

registerAction(ACTION_TYPES.ANSWER_DATASET_COUNT, answerDatasetCount);
registerAction(ACTION_TYPES.ANSWER_OPENING_HOURS, answerOpeningHours);
registerAction(ACTION_TYPES.ACKNOWLEDGE_MESSAGE, acknowledgeMessage);
registerAction(ACTION_TYPES.ASK_CLARIFICATION, askClarification);
registerAction(ACTION_TYPES.COMPARE_OPTIONS, compareOptions);
registerAction(ACTION_TYPES.EXPLAIN_RECOMMENDATION, explainRecommendation);
registerAction(ACTION_TYPES.FALLBACK_RESPONSE, fallbackResponse);
registerAction(ACTION_TYPES.HANDLE_CORRECTION, handleCorrection);
registerAction(ACTION_TYPES.RECOMMEND_COMBO, recommendCombo);
registerAction(ACTION_TYPES.RECOMMEND_DRINK, recommendDrink);
registerAction(ACTION_TYPES.RECOMMEND_FOOD, recommendFood);
