import express from 'express';
import {
    createAdminMenu,
    createAdminRestaurant,
    disableAdminMenu,
    disableAdminRestaurant,
    getAdminDashboard,
    listAdminFeedback,
    listAdminMenus,
    listAdminRestaurants,
    updateAdminMenu,
    updateAdminRestaurant,
    updateFeedbackNote,
    updateFeedbackStatus,
} from '../controllers/admin.controller.js';

const router = express.Router();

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
router.patch('/feedback/:id/status', updateFeedbackStatus);
router.patch('/feedback/:id/note', updateFeedbackNote);

export default router;
