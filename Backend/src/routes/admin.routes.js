import express from 'express';
import adminOnly from '../middleware/admin.middleware.js';
import protect from '../middleware/auth.middleware.js';
import {
  createAdminMenu,
  createAdminRestaurant,
  disableAdminMenu,
  disableAdminRestaurant,
  getAdminDashboard,
  listAdminFeedback,
  listAdminMenus,
  listAdminRestaurants,
  updateAdminFeedbackStatus,
  updateAdminMenu,
  updateAdminRestaurant,
} from '../controllers/admin.controller.js';

const router = express.Router();

router.use(protect, adminOnly);
router.get('/dashboard', getAdminDashboard);
router.get('/restaurants', listAdminRestaurants);
router.post('/restaurants', createAdminRestaurant);
router.put('/restaurants/:id', updateAdminRestaurant);
router.delete('/restaurants/:id', disableAdminRestaurant);
router.get('/menus', listAdminMenus);
router.post('/menus', createAdminMenu);
router.put('/menus/:id', updateAdminMenu);
router.delete('/menus/:id', disableAdminMenu);
router.get('/feedback', listAdminFeedback);
router.patch('/feedback/:id/status', updateAdminFeedbackStatus);
router.patch('/feedback/:id/note', updateAdminFeedbackStatus);

export default router;
