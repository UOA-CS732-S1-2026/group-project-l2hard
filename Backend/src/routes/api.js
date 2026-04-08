import express from 'express';
import authRouter from './auth.route.js';
import userRouter from './user.route.js';
import aiRoutes from './ai.routes.js';
import ragRoutes from './rag.routes.js';
<<<<<<< HEAD
import restaurantRouter from './restaurant.route.js';
import menuRouter from './menu.route.js';
=======
import profileRouter from './profile.route.js';
>>>>>>> main

const router = express.Router();

// test route
router.get('/test', (req, res) => {
    res.json({ message: 'Hello from backend API' });
});

// mount sub routes
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/ai', aiRoutes);
<<<<<<< HEAD
router.use('/rag', ragRoutes);

// 🔧 修复：餐厅和菜单路由独立挂载，避免路由冲突
// ✅ /api/restaurants 路由独立
router.use('/restaurants', restaurantRouter);

// ✅ /api/menus 路由独立
router.use('/menus', menuRouter);

=======
router.use('/profile', profileRouter);
>>>>>>> main
export default router;
