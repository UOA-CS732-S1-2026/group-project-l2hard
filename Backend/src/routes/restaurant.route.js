import express from 'express';
import protect from '../middleware/auth.middleware.js'; // 引入身份验证中间件
import adminOnly from '../middleware/admin.middleware.js';
import {
    getAllRestaurants,
    getRestaurantById,
    searchRestaurants,
    getRestaurantMenus,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant
} from '../controllers/restaurant.controller.js';

const router = express.Router();

// =====================================================
// 餐厅路由 (Restaurant Routes)
// =====================================================

/**
 * 保护路由 (管理员）
 */

// GET /api/restaurants - 获取所有餐厅，支持筛选
router.get('/', protect, adminOnly, getAllRestaurants);

// GET /api/restaurants/:id - 获取单个餐厅详情
router.get('/:id', protect, adminOnly, getRestaurantById);

// GET /api/restaurants/:id/menus - 获取餐厅的所有菜品
router.get('/:id/menus', protect, adminOnly, getRestaurantMenus);


/**
 * 受保护路由 (需要 JWT Token 才能操作)
 * 管理员功能：创建、更新、删除餐厅
 */

// POST /api/restaurants
router.post('/', protect, adminOnly, createRestaurant);


// PUT /api/restaurants/:id
router.put('/:id', protect, adminOnly, updateRestaurant);


// DELETE /api/restaurants/:id
router.delete('/:id', protect, adminOnly, deleteRestaurant);

export default router;