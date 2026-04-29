import { ACTION_TYPES } from './actionTypes.js';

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
