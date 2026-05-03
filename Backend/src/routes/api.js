import express from 'express';
import authRouter from './auth.route.js';
import userRouter from './user.route.js';
import aiRoutes from './ai.routes.js';
import ragRoutes from './rag.routes.js';
import restaurantRouter from './restaurant.route.js';
import menuRouter from './menu.route.js';
import profileRouter from './profile.route.js';
import favoriteRouter from './favorite.route.js';
import adminRoutes from './admin.routes.js';
import conversationRoutes from './conversation.routes.js';
import feedbackRoutes from './feedback.routes.js';

const router = express.Router();

// test route
router.get('/test', (req, res) => {
    res.json({ message: 'Hello from backend API' });
});

// mount sub routes
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/ai', aiRoutes);
router.use('/rag', ragRoutes);

// 🔧 修复：餐厅和菜单路由独立挂载，避免路由冲突
// ✅ /api/restaurants 路由独立
router.use('/restaurants', restaurantRouter);

// ✅ /api/menus 路由独立
router.use('/menus', menuRouter);

router.use('/profile', profileRouter);
router.use('/favorites', favoriteRouter);
router.use('/feedback', feedbackRoutes);
router.use('/conversations', conversationRoutes);
router.use('/admin', adminRoutes);
export default router;
