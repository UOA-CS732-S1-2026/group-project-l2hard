import express from 'express';
import {
  buildDatasetContext,
  buildDatasetCountReply,
  detectDatasetCountIntent,
  getLatestUserMessage,
  loadDataset,
  adjustTextPricesFromDataset,
} from '../services/dataset.service.js';
import {
  generateConversationTitle,
  streamChatCompletion,
} from '../services/forkcast-ai.service.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const safeMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    if (safeMessages.length === 0) {
      return res.status(400).send('No chat messages were provided.');
    }

    const dataset = await loadDataset();
    const latestUserMessage = getLatestUserMessage(safeMessages);
    const datasetCountIntent = detectDatasetCountIntent(latestUserMessage);

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');

    if (datasetCountIntent) {
      return res.end(buildDatasetCountReply(dataset, datasetCountIntent));
    }

    const response = await streamChatCompletion({
      messages: safeMessages,
      datasetContext: buildDatasetContext(dataset, safeMessages),
    });

    let aiText = '';
    for await (const chunk of response) {
      if (chunk.text) {
        aiText += chunk.text;
      }
    }

    const adjustedText = adjustTextPricesFromDataset(aiText, dataset);

    res.flushHeaders();
    res.write(adjustedText);
    return res.end();
  } catch (error) {
    console.error('Chat error:', error);

    if (res.headersSent) {
      return res.end();
    }

    return res
      .status(500)
      .send(error instanceof Error ? error.message : 'Failed to generate response');
  }
});

router.post('/title', async (req, res) => {
  try {
    const safeMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

     if (safeMessages.length === 0) {
      return res.status(400).json({ error: 'No chat messages were provided.' });
    }

    const title = await generateConversationTitle(safeMessages);
    return res.json({ title });
  } catch (error) {
    console.error('Title generation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate title'
    });
  }
});

export default router;
