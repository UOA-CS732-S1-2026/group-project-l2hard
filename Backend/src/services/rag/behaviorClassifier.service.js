import { normalizeNoisyMenuText } from './slotMatcher.service.js';

const normalizeText = (value = '') =>
  normalizeNoisyMenuText(value)
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const includesAny = (text = '', phrases = []) =>
  phrases.some((phrase) => normalizeText(text).includes(normalizeText(phrase)));

const GREETING_PHRASES = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening'];
const META_FOLLOWUP_PHRASES = [
  'why this',
  'why that',
  'why this one',
  'why the first one',
  'why first one',
  'why option one',
  'why option 1',
  'why recommend',
  'why did you',
  'what is the reason',
  "what's the reason",
  'why is this',
  'explain this',
  'how come',
];
const COMPARISON_PHRASES = [
  'what else',
  'anything else',
  'other options',
  'more options',
  'more choice',
  'more choices',
  'more option',
  'show me more',
  'compare',
  'alternatives',
  'another option',
  'another choice',
];
const CORRECTION_PHRASES = [
  'actually',
  'instead',
  'change it',
  'change to',
  'remove',
  'without',
  'no drink',
  'no beef',
  'not this',
  "that's not",
  'not that',
  'swap',
];
const NEW_TASK_PHRASES = [
  'new task',
  'start over',
  'forget it',
  'reset',
  'new topic',
  'switch to',
  'now i want',
  'i want something else',
  'different one',
  'another thing',
];

export const classifyTurnBehavior = ({ latestMessage = '', conversationContext = '' } = {}) => {
  const latest = normalizeText(latestMessage);
  const context = normalizeText(conversationContext);

  if (!latest) return 'greeting';

  if (includesAny(latest, META_FOLLOWUP_PHRASES)) {
    return 'meta_followup';
  }

  if (includesAny(latest, COMPARISON_PHRASES)) {
    return 'exploratory_comparison';
  }

  if (includesAny(latest, NEW_TASK_PHRASES)) {
    return 'new_task_soft';
  }

  if (
    includesAny(latest, CORRECTION_PHRASES) ||
    /^(no|nah|not really|nope)\b/i.test(latestMessage) ||
    /\b(no|not|without)\s+(drink|drinks|coffee|tea|bubble tea|boba|milk tea|food|meat|beef|pork|chicken|spicy)\b/i.test(latestMessage)
  ) {
    return 'correction_request';
  }

  if (includesAny(latest, GREETING_PHRASES) && latest.split(/\s+/).length <= 3 && !context) {
    return 'greeting';
  }

  const hasRequestKeywords = /\b(want|need|like|craving|recommend|suggest|looking for|show me|give me)\b/i.test(latestMessage);
  const hasFoodSignal = /\b(salad|burger|noodle|noodles|rice|pizza|pasta|sushi|bento|wrap|sandwich|soup|fries|dumpling|bun|meal|lunch|dinner|food)\b/i.test(latestMessage);
  const hasDrinkSignal = /\b(drink|drinks|coffee|tea|bubble tea|boba|milk tea|smoothie|juice|lemon tea)\b/i.test(latestMessage);
  const hasPreferenceSignal = /\b(spicy|sweet|healthy|light|fresh|filling|hot|cold|refreshing|cheap|budget|under\s+\$?\d+)/i.test(latestMessage);
  const hasSpecificSignal = hasFoodSignal || hasDrinkSignal || hasPreferenceSignal;
  const isShortRequestFragment = latest.split(/\s+/).filter(Boolean).length <= 4;

  if (hasSpecificSignal) {
    return 'explicit_request';
  }

  if (hasRequestKeywords && context) {
    return 'context_check';
  }

  if (hasRequestKeywords) {
    return isShortRequestFragment ? 'vague_request' : 'explicit_request';
  }

  if (context && /\b(under|budget|drink|coffee|tea|combo|and)\b/i.test(latestMessage)) {
    return 'progressive_refinement';
  }

  return 'vague_request';
};

export const shouldIgnorePreviousContext = (behaviorType = '') =>
  behaviorType === 'new_task_soft' || behaviorType === 'new_task_hard';
