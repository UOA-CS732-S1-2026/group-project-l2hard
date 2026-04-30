import express from 'express';
import {
    getAllMenus,
    getMenuById,
    searchMenus,
    createMenu,
    updateMenu,
    deleteMenu,
    getCategoryStats,
    getHomepageOptions,
    getHomepageOffers
} from '../controllers/menu.controller.js';

const router = express.Router();

// =====================================================
// 菜单路由 (Menu Routes)
// =====================================================

/**
 * GET /api/menus
 * 获取所有菜单项，支持按餐厅、分类、价格筛选
 * 查询参数示例: ?restaurantId=123&category=pasta&maxPrice=20
 */
router.get('/', getAllMenus);

/**
 * GET /api/menus/search/query?q=pizza
 * 搜索菜单项（按菜品名称或分类）
 * 注意：必须在ID路由之前定义，否则search会被当作ID处理
 */
router.get('/search/query', searchMenus);

/**
 * GET /api/menus/stats/categories
 * 获取菜品分类统计（用于分析和报表）
 * 返回各分类的菜品数量、平均价格、平均评分
 * 注意：必须在ID路由之前定义
 */
router.get('/stats/categories', getCategoryStats);

/**
 * GET /api/menus/homepage/options
 * 获取首页大项分类选项
 */
router.get('/homepage/options', getHomepageOptions);

/**
 * GET /api/menus/homepage/offers
 * 获取首页真实菜单推荐卡片
 */
router.get('/homepage/offers', getHomepageOffers);

/**
 * GET /api/menus/:id
 * 获取单个菜单项的详细信息
 */
router.get('/:id', getMenuById);

/**
 * POST /api/menus
 * 创建新菜单项
 * 请求体示例:
 * {
 *   "restaurantId": "507f1f77bcf86cd799439011",
 *   "name": "Spaghetti Carbonara",
 *   "category": "pasta",
 *   "price": 14.99,
 *   "rating": 4.5,
 *   "isAvailable": true
 * }
 */
router.post('/', createMenu);

/**
 * PUT /api/menus/:id
 * 更新菜单项信息
 */
router.put('/:id', updateMenu);

/**
 * DELETE /api/menus/:id
 * 删除菜单项
 */
router.delete('/:id', deleteMenu);

export default router;
