import { countMatches } from '../helpers/scoringUtils.js';

const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isGenericOnly = (value = '') => {
  const normalized = normalize(value);
  if (!normalized) return true;
  const genericPatterns = [
    'good option',
    'nice choice',
    'great pick',
    'budget friendly',
    'fits your request',
    'matches your request',
  ];
  return genericPatterns.some((pattern) => normalized === pattern || normalized.includes(pattern));
};

export const scoreReasonQuality = ({ caseItem, response }) => {
  const failureTypes = [];
  const reasons = (response?.recommendations || [])
    .map((item) => item?.reason)
    .filter(Boolean);

  if (!reasons.length) {
    const noReasonPenaltyStyles = new Set(['clarification', 'explanation']);
    return {
      score: noReasonPenaltyStyles.has(caseItem.expected_conversation_style) ? 2 : 0,
      label: noReasonPenaltyStyles.has(caseItem.expected_conversation_style) ? 'not_applicable' : 'weak',
      notes: noReasonPenaltyStyles.has(caseItem.expected_conversation_style)
        ? ['No reason quality penalty because this case does not require recommendation-card reasons.']
        : ['No recommendation reasons were returned.'],
      failureTypes: noReasonPenaltyStyles.has(caseItem.expected_conversation_style) ? [] : ['missing_reasons'],
    };
  }

  const combined = reasons.join(' ');
  const goodHits = countMatches(combined, caseItem.good_reason_signals || []);
  const badHits = countMatches(combined, caseItem.bad_reason_signals || []);
  const allSpecificEnough = reasons.every((reason) => !isGenericOnly(reason) && normalize(reason).split(' ').length >= 6);

  let score = 0;
  const notes = [];

  if (allSpecificEnough && goodHits >= 1 && badHits === 0) {
    score = 2;
    notes.push('Reasons are specific and tied to the user need.');
  } else if ((goodHits >= 1 || allSpecificEnough) && badHits <= 1) {
    score = 1;
    notes.push('Reasons are partly useful, but still somewhat generic.');
    failureTypes.push('partial_constraint_coverage');
  } else {
    score = 0;
    notes.push('Reasons are too generic or weakly aligned with the user need.');
    failureTypes.push('generic_reasoning');
  }

  return {
    score,
    label: ['weak', 'mixed', 'strong'][score],
    notes,
    failureTypes: [...new Set(failureTypes)],
  };
};
