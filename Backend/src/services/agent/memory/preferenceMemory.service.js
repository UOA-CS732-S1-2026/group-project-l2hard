import mongoose from 'mongoose';
import UserProfile from '../../../models/UserProfile.model.js';

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));
const unique = (items = []) => [...new Set(items.filter(Boolean))];

export const savePreferenceMemory = async ({ userId, query = {} } = {}) => {
  if (!userId || !isObjectId(userId)) return { saved: false, reason: 'missing_or_invalid_user' };

  const updates = {};
  if (query.cuisines?.length) updates.$addToSet = { ...(updates.$addToSet || {}), preferredCuisine: { $each: query.cuisines } };
  if (query.budget != null) {
    updates.$set = {
      ...(updates.$set || {}),
      defaultBudget: query.budget,
      defaultMaxBudget: query.budget,
    };
  }
  if (query.maxWalkingMinutes != null) updates.$set = { ...(updates.$set || {}), defaultDistance: query.maxWalkingMinutes };
  if (query.requestedFoods?.length) updates.$addToSet = { ...(updates.$addToSet || {}), favoriteFoodCategories: { $each: unique(query.requestedFoods) } };

  if (!Object.keys(updates).length) return { saved: false, reason: 'no_preference_signal' };

  await UserProfile.updateOne({ userId }, { $setOnInsert: { userId }, ...updates }, { upsert: true });
  return { saved: true };
};
