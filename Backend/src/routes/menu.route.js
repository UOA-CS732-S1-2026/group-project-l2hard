import express from 'express';
import protect, { optionalProtect } from '../middleware/auth.middleware.js';
import adminOnly from '../middleware/admin.middleware.js';
import {
  getAllMenus,
  getMenuById,
  searchMenus,
  createMenu,
  updateMenu,
  deleteMenu,
  getCategoryStats,
  getHomepageOptions,
  getHomepageOffers,
} from '../controllers/menu.controller.js';

const router = express.Router();

// Public routes
router.get('/', getAllMenus);
router.get('/search/query', searchMenus);
router.get('/stats/categories', getCategoryStats);
router.get('/homepage/options', optionalProtect, getHomepageOptions);
router.get('/homepage/offers', optionalProtect, getHomepageOffers);
router.get('/:id', getMenuById);

// Admin-only routes
router.post('/', protect, adminOnly, createMenu);
router.put('/:id', protect, adminOnly, updateMenu);
router.delete('/:id', protect, adminOnly, deleteMenu);

export default router;
