import express from 'express';
import protect from '../middleware/auth.middleware.js';
import { getCurrentUser } from '../controllers/auth.controller.js';

const router = express.Router();

router.use(protect);

// GET /api/users/me
router.get('/me', getCurrentUser);

export default router;
