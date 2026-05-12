import { parseUserLocationFromRequest } from '../../location.service.js';

const DEFAULT_TIMEZONE = 'Pacific/Auckland';

const parseRequestDate = (value) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const isValidTimezone = (value) => {
  if (!value) return false;

  try {
    new Intl.DateTimeFormat('en-NZ', { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
};

export const buildAgentContextFromRequest = ({ req, dataset } = {}) => ({
  messages: Array.isArray(req?.body?.messages) ? req.body.messages : [],
  dataset,
  debug: req?.query?.debug === 'true' || req?.body?.debug === true,
  returnEvalArtifacts: req?.query?.eval === 'true' || req?.body?.returnEvalArtifacts === true,
  userLocation: parseUserLocationFromRequest(req),
  preferenceProfile: req?.preferenceProfile || null,
  sessionId: req?.body?.sessionId || req?.body?.conversationId || null,
  userId: req?.user?._id || req?.user?.id || null,
  now: parseRequestDate(req?.body?.requestedAt || req?.body?.sentAt || req?.body?.clientSentAt),
  timezone: isValidTimezone(req?.body?.clientTimezone) ? req.body.clientTimezone : DEFAULT_TIMEZONE,
});
