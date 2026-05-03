import express from 'express';
import { optionalProtect } from '../middleware/auth.middleware.js';
import { createFeedback } from '../controllers/feedback.controller.js';

const router = express.Router();

router.post('/', optionalProtect, createFeedback);

export default router;
