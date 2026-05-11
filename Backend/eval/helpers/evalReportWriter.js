import fs from 'fs/promises';
import path from 'path';

const formatDimensionLine = (label, value) => `- ${label}: ${Number(value || 0).toFixed(2)}`;
const formatRateLine = (label, value) => `- ${label}: ${(Number(value || 0) * 100).toFixed(1)}%`;

export const writeEvalReports = async ({
  report,
  outputDir,
  saveTimestamped = false,
} = {}) => {
  await fs.mkdir(outputDir, { recursive: true });

  const latestJsonPath = path.join(outputDir, 'ai-eval-report.latest.json');
  const latestMdPath = path.join(outputDir, 'ai-eval-report.latest.md');

  const weakCases = report.caseResults.filter((item) => item.overallScore < 1.25);
  const markdown = [
    '# AI Eval Summary',
    '',
    formatDimensionLine('Retrieval quality average', report.averages.retrievalQuality),
    formatDimensionLine('Reason quality average', report.averages.reasonQuality),
    formatDimensionLine('Conversation usefulness average', report.averages.conversationUsefulness),
    formatDimensionLine('Final usefulness average', report.averages.finalUsefulness),
    formatDimensionLine('Overall average', report.averages.overall),
    '',
    `- Cases run: ${report.caseResults.length}`,
    '',
    '## Retrieval Robustness',
    `- Evaluated recommendations: ${report.retrievalMetrics?.evaluatedCount || 0}`,
    `- True positives: ${report.retrievalMetrics?.truePositiveCount || 0}`,
    `- False positives: ${report.retrievalMetrics?.falsePositiveCount || 0}`,
    `- False negatives: ${report.retrievalMetrics?.falseNegativeCount || 0}`,
    `- Top-1 false positives: ${report.retrievalMetrics?.top1FalsePositive || 0}`,
    `- Top-3 false positive cases: ${report.retrievalMetrics?.top3FalsePositive || 0}`,
    formatRateLine('Precision', report.retrievalMetrics?.precision),
    formatRateLine('Recall', report.retrievalMetrics?.recall),
    formatRateLine('False positive rate', report.retrievalMetrics?.falsePositiveRate),
    formatRateLine('False negative rate', report.retrievalMetrics?.falseNegativeRate),
    formatRateLine('Top-1 false positive rate', report.retrievalMetrics?.top1FalsePositiveRate),
    formatRateLine('Top-3 false positive case rate', report.retrievalMetrics?.top3FalsePositiveRate),
    '',
    '## Weak cases',
    ...(weakCases.length
      ? weakCases.map((item) => `- ${item.caseId} (${item.overallScore.toFixed(2)})`)
      : ['- None']),
    '',
    '## Case highlights',
    ...report.caseResults.map((item) => `- ${item.caseId}: retrieval ${item.scores.retrievalQuality}, reason ${item.scores.reasonQuality}, conversation ${item.scores.conversationUsefulness}, final ${item.scores.finalUsefulness}`),
    '',
  ].join('\n');

  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2));
  await fs.writeFile(latestMdPath, markdown);

  if (saveTimestamped) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(path.join(outputDir, `ai-eval-report.${stamp}.json`), JSON.stringify(report, null, 2));
    await fs.writeFile(path.join(outputDir, `ai-eval-report.${stamp}.md`), markdown);
  }

  return {
    latestJsonPath,
    latestMdPath,
  };
};
