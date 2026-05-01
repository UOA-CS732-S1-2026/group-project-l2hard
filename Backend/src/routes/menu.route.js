import express from 'express';
import protect from '../middleware/auth.middleware.js';
import adminOnly from '../middleware/admin.middleware.js';
import {
    getMenuById,
    createMenu,
    updateMenu,
    deleteMenu
} from '../controllers/menu.controller.js';

const router = express.Router();

// =====================================================
// Menu Routes
// =====================================================

// GET /api/menus/:id - 获取单个菜单详情(管理员)
router.get('/:id',protect, adminOnly, getMenuById);

// POST /api/menus - 创建菜单（管理员）
router.post('/', protect, adminOnly, createMenu);

// PUT /api/menus/:id - 更新菜单（管理员）
router.put('/:id', protect, adminOnly, updateMenu);

// DELETE /api/menus/:id - 删除菜单（管理员）
router.delete('/:id', protect, adminOnly, deleteMenu);

export default router;