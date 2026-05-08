export const scoreFinalUsefulness = ({ caseItem, response }) => {
  const recommendations = response?.recommendations || [];
  const replyText = String(response?.reply_text || '').trim();
  const style = caseItem.expected_conversation_style;
  const notes = [];

  if (style === 'clarification' || style === 'comparison' || style === 'explanation') {
    const score = replyText || response?.follow_up_question ? 2 : 0;
    notes.push(score === 2 ? 'The turn still helps the user continue the task.' : 'The turn does not give the user a useful next step.');
    return { score, label: ['weak', 'mixed', 'strong'][score], notes };
  }

  if (!recommendations.length) {
    return {
      score: 0,
      label: 'weak',
      notes: ['No recommendation was produced for a case that expected a usable answer.'],
    };
  }

  const wantsCombo = caseItem.case_id.includes('combo') || caseItem.latest_user_input.toLowerCase().includes(' and ');
  const hasComboCard = recommendations.some((item) => item?.recommendationType === 'combo' || item?.price_breakdown?.isCombo);
  let score = 1;

  if (wantsCombo && (recommendations.length >= 2 || hasComboCard)) {
    score = 2;
    notes.push('The final output gives the user a fuller decision-ready result.');
  } else if (!wantsCombo && recommendations.length >= 1 && replyText) {
    score = 2;
    notes.push('The final output is concise and decision-ready.');
  } else {
    notes.push('The final output is usable, but could support the decision more clearly.');
  }

  return {
    score,
    label: ['weak', 'mixed', 'strong'][score],
    notes,
  };
};
