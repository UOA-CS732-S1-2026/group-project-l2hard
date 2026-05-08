import { buildRecommendationText, countMatches, textIncludesAny } from '../helpers/scoringUtils.js';

export const scoreRetrievalQuality = ({ caseItem, response, evalArtifacts }) => {
  const failureTypes = [];
  const recommendations = response?.recommendations || [];
  const topCandidates = evalArtifacts?.topMenuCandidates || [];
  const topTexts = recommendations.length
    ? recommendations.slice(0, 3).map((item) => buildRecommendationText(item))
    : topCandidates.slice(0, 3).map((item) => [item?.name, item?.restaurantName, item?.primaryDishType, ...(item?.dishTypes || [])].filter(Boolean).join(' '));

  if (!topTexts.length) {
    const noRetrievalPenaltyStyles = new Set(['clarification', 'comparison', 'explanation']);
    const score = noRetrievalPenaltyStyles.has(caseItem.expected_conversation_style) ? 2 : 0;
    return {
      score,
      label: score === 2 ? 'not_applicable' : 'weak',
      notes: score === 2
        ? ['No retrieval quality penalty because this case is mainly about clarification or comparison flow.']
        : ['No usable top candidates were available.'],
      failureTypes: score === 2 ? [] : ['no_candidates'],
    };
  }

  const acceptableHits = topTexts.filter((text) => textIncludesAny(text, caseItem.acceptable_items || [])).length;
  const weakHits = topTexts.filter((text) => textIncludesAny(text, caseItem.weak_but_acceptable_items || [])).length;
  const badHits = topTexts.filter((text) => textIncludesAny(text, caseItem.bad_items || [])).length;

  let score = 0;
  const notes = [];

  if (acceptableHits >= 1 && badHits === 0) {
    score = 2;
    notes.push('Top candidates align with the expected user need.');
  } else if ((acceptableHits >= 1 || weakHits >= 1) && badHits <= 1) {
    score = 1;
    notes.push('There is at least one usable candidate, but the ranking is mixed.');
    failureTypes.push('mixed_ranking');
  } else {
    score = 0;
    notes.push('Top candidates do not align well with the expected user need.');
    failureTypes.push('constraint_leak');
  }

  const topOneText = topTexts[0] || '';
  if (textIncludesAny(topOneText, caseItem.bad_items || [])) {
    score = Math.max(0, score - 1);
    notes.push('The first result looks misaligned with the expected need.');
    failureTypes.push('bad_top_1');
  }

  const strongSignals = countMatches(topTexts.join(' '), caseItem.expected_user_need?.priority_signals || []);
  if (strongSignals >= 2 && score < 2) {
    score += 1;
    notes.push('Multiple priority signals still appear in the top candidates.');
  }

  return {
    score: Math.min(2, score),
    label: ['weak', 'mixed', 'strong'][Math.min(2, score)],
    notes,
    failureTypes: [...new Set(failureTypes)],
  };
};
