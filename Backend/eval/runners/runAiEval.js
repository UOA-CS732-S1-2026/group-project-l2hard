import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { runForkcastAgent } from '../../src/services/agent/core/agentRuntime.service.js';
import connectDB from '../../src/config/db.js';
import { loadDataset } from '../../src/services/dataset.service.js';
import { scoreRetrievalQuality } from '../judges/scoreRetrievalQuality.js';
import { scoreReasonQuality } from '../judges/scoreReasonQuality.js';
import { scoreConversationUsefulness } from '../judges/scoreConversationUsefulness.js';
import { scoreFinalUsefulness } from '../judges/scoreFinalUsefulness.js';
import { averageScore } from '../helpers/scoringUtils.js';
import { writeEvalReports } from '../helpers/evalReportWriter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const evalDir = path.resolve(__dirname, '..');
const reportsDir = path.join(evalDir, 'reports');
const datasetPath = path.join(evalDir, 'datasets', 'food-ai-eval-set.v1.json');

const readJson = async (filePath) => JSON.parse(await fs.readFile(filePath, 'utf8'));
const normalizeHistoryMessage = (entry) => {
  if (typeof entry === 'string') return { role: 'user', content: entry };
  if (entry && typeof entry === 'object') {
    return {
      role: entry.role || 'user',
      content: entry.content || entry.text || '',
      structuredContent: entry.structuredContent,
      referencedRecommendation: entry.referencedRecommendation,
    };
  }
  return { role: 'user', content: String(entry || '') };
};

const buildMessages = (caseItem) => [
  ...(caseItem.conversation_history || []).map(normalizeHistoryMessage),
  { role: 'user', content: caseItem.latest_user_input },
];

const shouldUseJudge = () => process.argv.includes('--use-judge');

const maybeCreateJudgeProvider = async () => {
  if (!shouldUseJudge()) return null;
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;
  const { DeepSeekProvider } = await import('../../src/services/ai/deepseekProvider.js');
  return new DeepSeekProvider({ apiKey });
};

const disabledProvider = {
  hasCredentials() {
    return false;
  },
};

const maybeLlmAdjustScore = async ({ judgeProvider, prompt, fallbackResult }) => {
  if (!judgeProvider) return fallbackResult;
  try {
    const result = await judgeProvider.chatCompletion({
      systemPrompt: 'You are a strict evaluator. Return JSON only.',
      messages: [{ role: 'user', content: prompt }],
      jsonSchemaDescription: 'Return {"score": number, "notes": ["string"]}. Score must be 0, 1, or 2.',
      temperature: 0.1,
    });
    const judgeScore = Number(result?.json?.score);
    if (![0, 1, 2].includes(judgeScore)) return fallbackResult;
    return {
      ...fallbackResult,
      score: judgeScore,
      notes: Array.isArray(result?.json?.notes) && result.json.notes.length
        ? result.json.notes
        : fallbackResult.notes,
      judgeUsed: true,
    };
  } catch {
    return fallbackResult;
  }
};

const buildReasonJudgePrompt = ({ caseItem, response }) => `Case: ${caseItem.case_id}
User need: ${caseItem.expected_user_need?.summary}
User latest input: ${caseItem.latest_user_input}
Recommendations:
${JSON.stringify(response.recommendations || [], null, 2)}

Score the reason quality from 0 to 2.
Focus only on specificity, usefulness, and alignment with the user's need.
Do not score database correctness or schema validity.`;
const buildConversationJudgePrompt = ({ caseItem, response }) => `Case: ${caseItem.case_id}
Expected conversation style: ${caseItem.expected_conversation_style}
Conversation history:
${JSON.stringify(caseItem.conversation_history || [], null, 2)}
Latest user input: ${caseItem.latest_user_input}
System reply:
${JSON.stringify({ reply_text: response.reply_text, follow_up_question: response.follow_up_question }, null, 2)}

Score the conversation usefulness from 0 to 2.
Focus only on whether the reply helps the user move forward naturally and efficiently.
Do not score database correctness.`;

const roundMetric = (value) => Number(Number(value || 0).toFixed(4));

const buildRetrievalMetricsSummary = (caseResults = []) => {
  const metrics = caseResults.map((item) => item.retrievalMetrics).filter(Boolean);
  const totals = metrics.reduce((accumulator, item) => ({
    evaluatedCount: accumulator.evaluatedCount + Number(item.evaluatedCount || 0),
    acceptableHits: accumulator.acceptableHits + Number(item.acceptableHits || 0),
    weakHits: accumulator.weakHits + Number(item.weakHits || 0),
    badHits: accumulator.badHits + Number(item.badHits || 0),
    truePositiveCount: accumulator.truePositiveCount + Number(item.truePositiveCount || 0),
    falsePositiveCount: accumulator.falsePositiveCount + Number(item.falsePositiveCount || 0),
    falseNegativeCount: accumulator.falseNegativeCount + Number(item.falseNegativeCount || 0),
    top1FalsePositive: accumulator.top1FalsePositive + Number(item.top1FalsePositive || 0),
    top3FalsePositive: accumulator.top3FalsePositive + Number(item.top3FalsePositive || 0),
  }), {
    evaluatedCount: 0,
    acceptableHits: 0,
    weakHits: 0,
    badHits: 0,
    truePositiveCount: 0,
    falsePositiveCount: 0,
    falseNegativeCount: 0,
    top1FalsePositive: 0,
    top3FalsePositive: 0,
  });
  const casesWithExpectedRelevant = metrics.filter((item) => item.hasExpectedRelevantItems).length || metrics.length;

  return {
    ...totals,
    caseCount: metrics.length,
    falsePositiveRate: roundMetric(totals.evaluatedCount ? totals.falsePositiveCount / totals.evaluatedCount : 0),
    top1FalsePositiveRate: roundMetric(metrics.length ? totals.top1FalsePositive / metrics.length : 0),
    top3FalsePositiveRate: roundMetric(metrics.length ? totals.top3FalsePositive / metrics.length : 0),
    falseNegativeRate: roundMetric(casesWithExpectedRelevant ? totals.falseNegativeCount / casesWithExpectedRelevant : 0),
    precision: roundMetric(
      totals.truePositiveCount + totals.falsePositiveCount
        ? totals.truePositiveCount / (totals.truePositiveCount + totals.falsePositiveCount)
        : 1
    ),
    recall: roundMetric(
      totals.truePositiveCount + totals.falseNegativeCount
        ? totals.truePositiveCount / (totals.truePositiveCount + totals.falseNegativeCount)
        : 1
    ),
  };
};

const main = async () => {
  const saveTimestamped = process.argv.includes('--save');
  const isDatabaseConnected = await connectDB();
  if (!isDatabaseConnected) {
    throw new Error('AI eval requires MongoDB because it now uses the database dataset source.');
  }

  const [cases, dataset, judgeProvider] = await Promise.all([
    readJson(datasetPath),
    loadDataset({ forceRefresh: true }),
    maybeCreateJudgeProvider(),
  ]);

  const caseResults = [];

  for (const caseItem of cases) {
    const response = await runForkcastAgent({
      messages: buildMessages(caseItem),
      dataset,
      debug: true,
      providerOverride: judgeProvider ? null : disabledProvider,
    });

    const evalArtifacts = response.evalArtifacts || response.eval || {};
    const retrieval = scoreRetrievalQuality({ caseItem, response, evalArtifacts });
    let reason = scoreReasonQuality({ caseItem, response, evalArtifacts });
    let conversation = scoreConversationUsefulness({ caseItem, response, evalArtifacts });
    const finalUsefulness = scoreFinalUsefulness({ caseItem, response, evalArtifacts });

    if (judgeProvider) {
      reason = await maybeLlmAdjustScore({
        judgeProvider,
        fallbackResult: reason,
        prompt: buildReasonJudgePrompt({ caseItem, response }),
      });
      conversation = await maybeLlmAdjustScore({
        judgeProvider,
        fallbackResult: conversation,
        prompt: buildConversationJudgePrompt({ caseItem, response }),
      });
    }

    const overallScore = averageScore([
      retrieval.score,
      reason.score,
      conversation.score,
      finalUsefulness.score,
    ]);

    caseResults.push({
      caseId: caseItem.case_id,
      latestUserInput: caseItem.latest_user_input,
      scores: {
        retrievalQuality: retrieval.score,
        reasonQuality: reason.score,
        conversationUsefulness: conversation.score,
        finalUsefulness: finalUsefulness.score,
      },
      notes: {
        retrieval: retrieval.notes,
        reason: reason.notes,
        conversation: conversation.notes,
        final: finalUsefulness.notes,
      },
      failureTypes: {
        retrieval: retrieval.failureTypes || [],
        reason: reason.failureTypes || [],
      },
      retrievalMetrics: retrieval.metrics || null,
      overallScore,
      providerUsed: Boolean(evalArtifacts.providerUsed),
      response: {
        reply_text: response.reply_text,
        follow_up_question: response.follow_up_question,
        recommendations: response.recommendations || [],
      },
      evalDebug: {
        activeConstraintMode: evalArtifacts.activeConstraintMode || null,
        retrievalNotes: evalArtifacts.retrievalNotes || [],
        query: evalArtifacts.query || null,
        fallbackMeta: evalArtifacts.fallbackMeta || null,
      },
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    datasetSource: datasetPath,
    dataSource: 'mongodb',
    judgeMode: judgeProvider ? 'deepseek_optional' : 'rule_only',
    caseResults,
    averages: {
      retrievalQuality: averageScore(caseResults.map((item) => item.scores.retrievalQuality)),
      reasonQuality: averageScore(caseResults.map((item) => item.scores.reasonQuality)),
      conversationUsefulness: averageScore(caseResults.map((item) => item.scores.conversationUsefulness)),
      finalUsefulness: averageScore(caseResults.map((item) => item.scores.finalUsefulness)),
      overall: averageScore(caseResults.map((item) => item.overallScore)),
    },
    retrievalMetrics: buildRetrievalMetricsSummary(caseResults),
  };

  const outputs = await writeEvalReports({
    report,
    outputDir: reportsDir,
    saveTimestamped,
  });

  console.log('AI eval complete.');
  console.log(`Cases run: ${caseResults.length}`);
  console.log(`Overall average: ${report.averages.overall.toFixed(2)}`);
  console.log(`JSON report: ${outputs.latestJsonPath}`);
  console.log(`Markdown report: ${outputs.latestMdPath}`);
};

main().catch((error) => {
  console.error('AI eval failed:', error);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});
