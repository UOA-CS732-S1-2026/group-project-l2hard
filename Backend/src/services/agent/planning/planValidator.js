import { hasActionHandler, listActionTypes } from '../actions/actionRegistry.js';
import { hasTool, listToolTypes } from '../tools/toolRegistry.js';

export const validatePlan = (plan = {}) => {
  const issues = [];
  const warnings = [];
  if (!plan.actionType) issues.push('Missing actionType.');
  else if (!listActionTypes().includes(plan.actionType)) issues.push(`Unknown actionType: ${plan.actionType}.`);
  else if (!hasActionHandler(plan.actionType)) issues.push(`No registered action handler for ${plan.actionType}.`);

  if (!Array.isArray(plan.toolsRequired)) issues.push('toolsRequired must be an array.');
  else {
    plan.toolsRequired.forEach((toolType) => {
      if (!listToolTypes().includes(toolType)) issues.push(`Unknown toolType: ${toolType}.`);
      else if (!hasTool(toolType)) warnings.push(`No registered runtime executor for optional tool ${toolType}.`);
    });
  }

  if (!plan.query) warnings.push('Plan has no parsed query payload.');

  return { valid: issues.length === 0, issues, warnings };
};
