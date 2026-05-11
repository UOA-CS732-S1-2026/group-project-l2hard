import mongoose from 'mongoose';
import UserProfile from '../../../models/UserProfile.model.js';

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));
const unique = (items = []) => [...new Set(items.filter(Boolean))];

const hasStablePreferenceLanguage = (query = {}) => /\b(always|usually|prefer|favorite|favourite|i like|i love|my go to|default)\b/i.test(query.raw || '');
const hasCurrentOnlyLanguage = (query = {}) => /\b(today|now|right now|this time|for lunch|tonight|under|below|less than|nearby|close|quick)\b/i.test(query.raw || '');

export const savePreferenceMemory = async ({ userId, query = {} } = {}) => {
  if (!userId || !isObjectId(userId)) return { saved: false, reason: 'missing_or_invalid_user' };
  const stablePreference = hasStablePreferenceLanguage(query) && !hasCurrentOnlyLanguage(query);

  const updates = {};
  if (stablePreference && query.cuisines?.length) updates.$addToSet = { ...(updates.$addToSet || {}), preferredCuisine: { $each: query.cuisines } };
  if (stablePreference && query.budget != null) {
    updates.$set = {
      ...(updates.$set || {}),
      defaultBudget: query.budget,
      defaultMaxBudget: query.budget,
    };
  }
  if (stablePreference && query.maxWalkingMinutes != null) updates.$set = { ...(updates.$set || {}), defaultDistance: query.maxWalkingMinutes };
  if (stablePreference && query.requestedFoods?.length) updates.$addToSet = { ...(updates.$addToSet || {}), favoriteFoodCategories: { $each: unique(query.requestedFoods) } };

  const shortTermSignals = unique([
    ...(query.requestedFoods || []),
    ...(query.requestedDrinks || []),
    ...(query.cuisines || []),
  ]);
  if (shortTermSignals.length) {
    updates.$set = {
      ...(updates.$set || {}),
      'agentMemory.lastIntentSignals': shortTermSignals,
      'agentMemory.lastIntentAt': new Date(),
    };
  }

  if (!Object.keys(updates).length) return { saved: false, reason: 'no_preference_signal' };

  await UserProfile.updateOne({ userId }, { $setOnInsert: { userId }, ...updates }, { upsert: true });
  return { saved: true, stablePreference };
};
