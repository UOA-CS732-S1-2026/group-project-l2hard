import express from 'express';
import protect from '../middleware/auth.middleware.js'; // 必须引入权限中间件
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

// 公开路由
router.get('/', getAllMenus);

// 路径对齐：由 /search/query 改为 /search
router.get('/search', searchMenus); 

router.get('/stats/categories', getCategoryStats);
<<<<<<< HEAD
=======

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
>>>>>>> main
router.get('/:id', getMenuById);

// 受保护路由：增加 protect 中间件
router.post('/', protect, createMenu);
router.put('/:id', protect, updateMenu);
router.delete('/:id', protect, deleteMenu);

export default router;