import express from 'express';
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
 * GET /api/restaurants
 * 获取所有餐厅，支持筛选
 * 查询参数示例: ?priceRange=low&isCampusVendor=true
 */
router.get('/', getAllRestaurants);

/**
 * GET /api/restaurants/search/query?q=pizza
 * 搜索餐厅（按名称或菜系）
 * 注意：必须在ID路由之前定义，否则search会被当作ID处理
 */
router.get('/search/query', searchRestaurants);

/**
 * GET /api/restaurants/:id
 * 获取单个餐厅的详细信息
 */
router.get('/:id', getRestaurantById);

/**
 * GET /api/restaurants/:id/menus
 * 获取某个餐厅的所有菜单项
 * 这是一个关键接口，用于展示餐厅的所有菜品
 */
router.get('/:id/menus', getRestaurantMenus);

/**
 * POST /api/restaurants
 * 创建新餐厅（管理员功能）
 * 请求体示例:
 * {
 *   "name": "Italian Restaurant",
 *   "location": { "address": "123 Main St", "geo": { "type": "Point", "coordinates": [174.77, -41.29] } },
 *   "cuisineTypes": ["italian", "pasta"],
 *   "priceRange": "medium",
 *   "isCampusVendor": false
 * }
 */
router.post('/', createRestaurant);

/**
 * PUT /api/restaurants/:id
 * 更新餐厅信息
 */
router.put('/:id', updateRestaurant);

/**
 * DELETE /api/restaurants/:id
 * 删除餐厅及其所有菜单项
 */
router.delete('/:id', deleteRestaurant);

export default router;
