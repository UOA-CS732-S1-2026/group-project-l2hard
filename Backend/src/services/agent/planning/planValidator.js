export const validatePlan = (plan = {}) => {
  const issues = [];
  if (!plan.actionType) issues.push('Missing actionType.');
  if (!Array.isArray(plan.toolsRequired)) issues.push('toolsRequired must be an array.');
  return { valid: issues.length === 0, issues };
};
