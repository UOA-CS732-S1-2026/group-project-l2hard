import { TOOL_TYPES } from './toolTypes.js';

const tools = new Map();

export const registerTool = (toolType, tool) => {
  if (!toolType || !tool || typeof tool.execute !== 'function') {
    throw new Error('registerTool requires a toolType and a tool with execute().');
  }
  tools.set(toolType, tool);
};

export const getTool = (toolType) => tools.get(toolType) || null;

export const listToolTypes = () => Object.values(TOOL_TYPES);

export const hasTool = (toolType) => tools.has(toolType);
