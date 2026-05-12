import { TOOL_TYPES } from './toolTypes.js';
import { execute as comboBuilder } from './comboBuilder.tool.js';
import { execute as datasetCount } from './datasetCount.tool.js';
import { execute as distanceCalculator } from './distanceCalculator.tool.js';
import { execute as llmGenerator } from './llmGenerator.tool.js';
import { execute as menuRetrieval } from './menuRetrieval.tool.js';

const tools = new Map();

const executeMetadataTool = async (input = {}) => ({
  input: { actionType: input.plan?.actionType },
  output: null,
  success: true,
  latencyMs: 0,
  error: null,
});

export const registerTool = (toolType, tool) => {
  if (!toolType || !tool || typeof tool.execute !== 'function') {
    throw new Error('registerTool requires a toolType and a tool with execute().');
  }
  tools.set(toolType, tool);
};

export const getTool = (toolType) => tools.get(toolType) || null;

export const listToolTypes = () => Object.values(TOOL_TYPES);

export const hasTool = (toolType) => tools.has(toolType);

registerTool(TOOL_TYPES.COMBO_BUILDER, { execute: comboBuilder });
registerTool(TOOL_TYPES.DATASET_COUNT, { execute: datasetCount });
registerTool(TOOL_TYPES.DISTANCE_CALCULATOR, { execute: distanceCalculator });
registerTool(TOOL_TYPES.FALLBACK_GENERATOR, { execute: executeMetadataTool });
registerTool(TOOL_TYPES.GROUNDING_GUARD, { execute: executeMetadataTool });
registerTool(TOOL_TYPES.LLM_GENERATOR, { execute: llmGenerator });
registerTool(TOOL_TYPES.MENU_RETRIEVAL, { execute: menuRetrieval });
registerTool(TOOL_TYPES.PREFERENCE_EXTRACTOR, { execute: executeMetadataTool });
registerTool(TOOL_TYPES.QUERY_UNDERSTANDING, { execute: executeMetadataTool });
