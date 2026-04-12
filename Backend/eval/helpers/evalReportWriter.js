import fs from 'fs/promises';
import path from 'path';

const formatDimensionLine = (label, value) => `- ${label}: ${Number(value || 0).toFixed(2)}`;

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
