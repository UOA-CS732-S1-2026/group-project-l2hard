import fs from 'fs/promises';
import path from 'path';

const rootDir = path.resolve(process.cwd(), 'eval/reports');

const readJson = async (filePath) => JSON.parse(await fs.readFile(filePath, 'utf8'));
const formatDelta = (value) => (value > 0 ? `+${value.toFixed(2)}` : value.toFixed(2));

const main = async () => {
  const [, , previousPathArg, currentPathArg] = process.argv;
  const previousPath = previousPathArg || path.join(rootDir, 'ai-eval-report.previous.json');
  const currentPath = currentPathArg || path.join(rootDir, 'ai-eval-report.latest.json');

  const [previous, current] = await Promise.all([readJson(previousPath), readJson(currentPath)]);

  const lines = [
    '# AI Eval Comparison',
    '',
    `- Retrieval quality delta: ${formatDelta(current.averages.retrievalQuality - previous.averages.retrievalQuality)}`,
    `- Reason quality delta: ${formatDelta(current.averages.reasonQuality - previous.averages.reasonQuality)}`,
    `- Conversation usefulness delta: ${formatDelta(current.averages.conversationUsefulness - previous.averages.conversationUsefulness)}`,
    `- Final usefulness delta: ${formatDelta(current.averages.finalUsefulness - previous.averages.finalUsefulness)}`,
    `- Overall delta: ${formatDelta(current.averages.overall - previous.averages.overall)}`,
  ];

  console.log(lines.join('\n'));
};

main().catch((error) => {
  console.error('AI eval comparison failed:', error);
  process.exitCode = 1;
});
