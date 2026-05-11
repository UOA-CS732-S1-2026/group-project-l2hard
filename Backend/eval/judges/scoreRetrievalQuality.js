import { buildRecommendationItemText, buildRecommendationText, countMatches, textIncludesAny } from '../helpers/scoringUtils.js';

export const scoreRetrievalQuality = ({ caseItem, response, evalArtifacts }) => {
  const failureTypes = [];
  const recommendations = response?.recommendations || [];
  const topCandidates = evalArtifacts?.topMenuCandidates || [];
  const topTexts = recommendations.length
    ? recommendations.slice(0, 3).map((item) => buildRecommendationText(item))
    : topCandidates.slice(0, 3).map((item) => [item?.name, item?.restaurantName, item?.primaryDishType, ...(item?.dishTypes || [])].filter(Boolean).join(' '));
  const topItemTexts = recommendations.length
    ? recommendations.slice(0, 3).map((item) => buildRecommendationItemText(item))
    : topCandidates.slice(0, 3).map((item) => [item?.name, item?.restaurantName, item?.primaryDishType, ...(item?.dishTypes || [])].filter(Boolean).join(' '));

  if (!topTexts.length) {
    const noRetrievalPenaltyStyles = new Set(['clarification', 'comparison', 'explanation']);
    const score = noRetrievalPenaltyStyles.has(caseItem.expected_conversation_style) ? 2 : 0;
    const falseNegative = !noRetrievalPenaltyStyles.has(caseItem.expected_conversation_style) &&
      ((caseItem.acceptable_items || []).length || (caseItem.weak_but_acceptable_items || []).length);
    return {
      score,
      label: score === 2 ? 'not_applicable' : 'weak',
      notes: score === 2
        ? ['No retrieval quality penalty because this case is mainly about clarification or comparison flow.']
        : ['No usable top candidates were available.'],
      failureTypes: score === 2 ? [] : ['no_candidates'],
      metrics: {
        evaluatedCount: 0,
        hasExpectedRelevantItems: falseNegative,
        acceptableHits: 0,
        weakHits: 0,
        badHits: 0,
        falsePositiveCount: 0,
        falseNegativeCount: falseNegative ? 1 : 0,
        top1FalsePositive: 0,
        top3FalsePositive: 0,
        hasRelevantResult: false,
        falsePositiveRate: 0,
        falseNegativeRate: falseNegative ? 1 : 0,
        precision: 0,
        recall: falseNegative ? 0 : 1,
      },
    };
  }

  const acceptableHits = topTexts.filter((text) => textIncludesAny(text, caseItem.acceptable_items || [])).length;
  const weakHits = topTexts.filter((text) => textIncludesAny(text, caseItem.weak_but_acceptable_items || [])).length;
  const badHits = topItemTexts.filter((text) => textIncludesAny(text, caseItem.bad_items || [])).length;
  const falsePositiveCount = badHits;
  const hasExpectedRelevantItems = Boolean((caseItem.acceptable_items || []).length || (caseItem.weak_but_acceptable_items || []).length);
  const hasRelevantResult = acceptableHits + weakHits > 0;
  const falseNegativeCount = hasExpectedRelevantItems && !hasRelevantResult ? 1 : 0;
  const topOneText = topItemTexts[0] || '';
  const top1FalsePositive = textIncludesAny(topOneText, caseItem.bad_items || []) ? 1 : 0;
  const top3FalsePositive = badHits > 0 ? 1 : 0;
  const truePositiveCount = acceptableHits + weakHits;
  const evaluatedCount = topTexts.length;
  const precision = truePositiveCount + falsePositiveCount > 0
    ? truePositiveCount / (truePositiveCount + falsePositiveCount)
    : hasExpectedRelevantItems ? 0 : 1;
  const recall = hasExpectedRelevantItems ? (hasRelevantResult ? 1 : 0) : 1;
  const metrics = {
    evaluatedCount,
    hasExpectedRelevantItems,
    acceptableHits,
    weakHits,
    badHits,
    truePositiveCount,
    falsePositiveCount,
    falseNegativeCount,
    top1FalsePositive,
    top3FalsePositive,
    hasRelevantResult,
    falsePositiveRate: evaluatedCount ? falsePositiveCount / evaluatedCount : 0,
    falseNegativeRate: falseNegativeCount,
    precision,
    recall,
  };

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

  if (top1FalsePositive) {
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
    metrics,
  };
};
