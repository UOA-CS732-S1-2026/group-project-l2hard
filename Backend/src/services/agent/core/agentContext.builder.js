import { parseUserLocationFromRequest } from '../../location.service.js';

export const buildAgentContextFromRequest = ({ req, dataset } = {}) => ({
  messages: Array.isArray(req?.body?.messages) ? req.body.messages : [],
  dataset,
  debug: req?.query?.debug === 'true' || req?.body?.debug === true,
  returnEvalArtifacts: req?.query?.eval === 'true' || req?.body?.returnEvalArtifacts === true,
  userLocation: parseUserLocationFromRequest(req),
  preferenceProfile: req?.preferenceProfile || null,
  sessionId: req?.body?.sessionId || req?.body?.conversationId || null,
  userId: req?.user?._id || req?.user?.id || req?.body?.userId || null,
});
