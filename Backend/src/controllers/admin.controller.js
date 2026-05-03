import Feedback from '../models/Feedback.model.js';
import Menu from '../models/Menu.model.js';
import Restaurant from '../models/Restaurant.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
  res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
  res.status(code).json({ code, msg, data: null });

const normalizeRestaurantPayload = (payload = {}) => ({
  name: payload.name,
  location: payload.location || {
    address: payload.address || '',
    geo: {
      type: 'Point',
      coordinates: [Number(payload.lng || payload.longitude || 0), Number(payload.lat || payload.latitude || 0)],
    },
    distanceFromCampus: Number(payload.distanceFromCampus || 0),
    googleMapsUrl: payload.googleMapsUrl || '#',
  },
  cuisineTypes: Array.isArray(payload.cuisineTypes)
    ? payload.cuisineTypes
    : String(payload.cuisineTypes || 'general').split(',').map((item) => item.trim()).filter(Boolean),
  priceRange: payload.priceRange || 'low',
  rating: Number(payload.rating || 3),
  openingHours: payload.openingHours || [],
  isCampusVendor: Boolean(payload.isCampusVendor),
  isAvailable: payload.isAvailable !== false,
});

export const getAdminDashboard = async (req, res) => {
  try {
    const [restaurantCount, menuCount, feedbackCount, newFeedbackCount, unavailableMenuCount] = await Promise.all([
      Restaurant.countDocuments(),
      Menu.countDocuments(),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: 'new' }),
      Menu.countDocuments({ isAvailable: false }),
    ]);

    return successResponse(res, { restaurantCount, menuCount, feedbackCount, newFeedbackCount, unavailableMenuCount });
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const listAdminRestaurants = async (req, res) => {
  try {
    const restaurants = await Restaurant.find().sort({ updatedAt: -1 }).lean();
    return successResponse(res, restaurants);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const createAdminRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.create(normalizeRestaurantPayload(req.body));
    return successResponse(res, restaurant, 'Restaurant created successfully', 201);
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};

export const updateAdminRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      normalizeRestaurantPayload(req.body),
      { new: true, runValidators: true }
    );
    if (!restaurant) return errorResponse(res, 'Restaurant not found', 404);
    return successResponse(res, restaurant, 'Restaurant updated successfully');
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};

export const disableAdminRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { isAvailable: false }, { new: true });
    if (!restaurant) return errorResponse(res, 'Restaurant not found', 404);
    return successResponse(res, restaurant, 'Restaurant disabled successfully');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const listAdminMenus = async (req, res) => {
  try {
    const menus = await Menu.find().populate('restaurantId', 'name').sort({ updatedAt: -1 }).lean();
    return successResponse(res, menus);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const createAdminMenu = async (req, res) => {
  try {
    const menu = await Menu.create({
      restaurantId: req.body.restaurantId,
      name: req.body.name,
      category: req.body.category || 'general',
      price: Number(req.body.price || 0),
      rating: Number(req.body.rating || 3),
      isAvailable: req.body.isAvailable !== false,
      normalizedCategory: req.body.normalizedCategory || null,
      primaryDishType: req.body.primaryDishType || null,
      dishTypes: req.body.dishTypes || [],
      proteinTags: req.body.proteinTags || [],
      cuisineTags: req.body.cuisineTags || [],
      mealTags: req.body.mealTags || [],
    });
    return successResponse(res, menu, 'Menu created successfully', 201);
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};

export const updateAdminMenu = async (req, res) => {
  try {
    const menu = await Menu.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!menu) return errorResponse(res, 'Menu not found', 404);
    return successResponse(res, menu, 'Menu updated successfully');
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};

export const disableAdminMenu = async (req, res) => {
  try {
    const menu = await Menu.findByIdAndUpdate(req.params.id, { isAvailable: false }, { new: true });
    if (!menu) return errorResponse(res, 'Menu not found', 404);
    return successResponse(res, menu, 'Menu disabled successfully');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const listAdminFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find().populate('userId', 'username email').sort({ createdAt: -1 }).limit(200).lean();
    return successResponse(res, feedback);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const updateAdminFeedbackStatus = async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, adminNote: req.body.adminNote ?? undefined },
      { new: true, runValidators: true }
    );
    if (!feedback) return errorResponse(res, 'Feedback not found', 404);
    return successResponse(res, feedback, 'Feedback updated successfully');
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};
