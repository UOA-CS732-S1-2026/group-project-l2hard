import express from 'express';
import protect from '../middleware/auth.middleware.js'; // 引入身份验证中间件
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
 * 公开路由 (无需登录即可访问)
 */

// GET /api/restaurants - 获取所有餐厅，支持筛选
router.get('/', getAllRestaurants);

// GET /api/restaurants/search?q=pizza - 搜索餐厅
// 注意：必须在 /:id 路由之前定义
router.get('/search', searchRestaurants);

// GET /api/restaurants/:id - 获取单个餐厅详情
router.get('/:id', getRestaurantById);

// GET /api/restaurants/:id/menus - 获取餐厅的所有菜品
router.get('/:id/menus', getRestaurantMenus);


/**
 * 受保护路由 (需要 JWT Token 才能操作)
 * 管理员功能：创建、更新、删除餐厅
 */

// POST /api/restaurants
router.post('/', protect, createRestaurant);

// PUT /api/restaurants/:id
router.put('/:id', protect, updateRestaurant);

// DELETE /api/restaurants/:id
router.delete('/:id', protect, deleteRestaurant);

export default router;