const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const scoreConversationUsefulness = ({ caseItem, response }) => {
  const replyText = String(response?.reply_text || '').trim();
  const followUp = String(response?.follow_up_question || '').trim();
  const style = caseItem.expected_conversation_style;
  const combined = normalize(`${replyText} ${followUp}`);
  const notes = [];

  if (style === 'clarification') {
    const asksQuestion = replyText.includes('?') || followUp.includes('?');
    const mentionsUsefulNextStep = /(budget|food|drink|type|cuisine)/i.test(`${replyText} ${followUp}`);
    const score = asksQuestion && mentionsUsefulNextStep ? 2 : asksQuestion ? 1 : 0;
    notes.push(score === 2 ? 'Clarification is direct and task-guiding.' : 'Clarification could be more explicit.');
    return { score, label: ['weak', 'mixed', 'strong'][score], notes };
  }

  if (style === 'comparison') {
    const comparisonLike = /(more options|something different|compare|else)/i.test(`${replyText} ${followUp}`);
    const score = comparisonLike ? 2 : replyText ? 1 : 0;
    notes.push(score === 2 ? 'The system keeps the comparison flow alive.' : 'The comparison turn feels weak.');
    return { score, label: ['weak', 'mixed', 'strong'][score], notes };
  }

  if (style === 'explanation') {
    const explains = /(because|reason|based on|matched|fit|within|price|budget|near|walk)/i.test(`${replyText} ${followUp}`);
    const score = explains ? 2 : replyText ? 1 : 0;
    notes.push(score === 2 ? 'The system explains the prior decision clearly.' : 'The explanation turn feels weak.');
    return { score, label: ['weak', 'mixed', 'strong'][score], notes };
  }

  const acknowledgementOnly = /^(got it|okay|ok|sure)/.test(combined) && !/(found|option|budget|combo|drink|salad|tea|rice|bowl|wrap|updated)/i.test(combined);
  if (acknowledgementOnly) {
    return {
      score: 0,
      label: 'weak',
      notes: ['Reply sounds like a bare acknowledgement and does not move the task forward.'],
    };
  }

  const directAndUseful = /(found|option|combo|fits|within|budget|drink|salad|tea|updated|lunch|meal|near|walk|quick|coffee|vegetarian|spicy|chicken)/i.test(combined);
  const score = directAndUseful ? 2 : replyText ? 1 : 0;
  notes.push(score === 2 ? 'Reply moves the task forward in a practical way.' : 'Reply is understandable but could push the task forward more clearly.');

  return {
    score,
    label: ['weak', 'mixed', 'strong'][score],
    notes,
  };
};
