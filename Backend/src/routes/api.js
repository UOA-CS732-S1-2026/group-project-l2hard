import express from 'express';
import authRouter from './auth.route.js';
import userRouter from './user.route.js';

const router = express.Router();

// test route
router.get('/test', (req, res) => {
    res.json({ message: 'Hello from backend API' });
});

// mount sub routes
router.use('/auth', authRouter);
router.use('/users', userRouter);

export default router;
