import mongoose from 'mongoose';
import Feedback from '../models/Feedback.model.js';
import Menu from '../models/Menu.model.js';
import Restaurant from '../models/Restaurant.model.js';

const FEEDBACK_STATUSES = ['new', 'reviewed', 'resolved', 'ignored'];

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

const normalizeMenuPayload = (payload = {}) => ({
  restaurantId: payload.restaurantId,
  name: payload.name,
  category: payload.category || 'general',
  price: Number(payload.price || 0),
  rating: Number(payload.rating || 3),
  isAvailable: payload.isAvailable !== false,
  normalizedCategory: payload.normalizedCategory || null,
  primaryDishType: payload.primaryDishType || null,
  dishTypes: payload.dishTypes || [],
  proteinTags: payload.proteinTags || [],
  cuisineTags: payload.cuisineTags || [],
  mealTags: payload.mealTags || [],
});

const ensureRestaurantExists = async (restaurantId) => {
  if (!restaurantId) {
    return { error: 'restaurantId is required', code: 400 };
  }

  if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
    return { error: 'Invalid restaurantId format', code: 400 };
  }

  const restaurant = await Restaurant.findById(restaurantId).select('_id').lean();
  if (!restaurant) {
    return { error: 'Restaurant not found', code: 404 };
  }

  return { restaurant };
};

const normalizeStatusKey = (status) => {
  const key = String(status || '').trim().toLowerCase();
  return FEEDBACK_STATUSES.includes(key) ? key : 'new';
};

const getMenuGroupLabel = (menu = {}) => {
  const dishType = Array.isArray(menu.dishTypes) ? menu.dishTypes.find(Boolean) : '';
  const label = menu.normalizedCategory || menu.category || menu.primaryDishType || dishType || 'Uncategorized';
  return String(label).trim().toLowerCase() || 'uncategorized';
};

export const getAdminDashboard = async (req, res) => {
  try {
    const [
      restaurantCount,
      menuCount,
      feedbackCount,
      newFeedbackCount,
      unavailableMenuCount,
      recentNewFeedback,
      unavailableMenus,
      feedbackStatusRows,
      menuGroupSourceRows,
    ] = await Promise.all([
      Restaurant.countDocuments(),
      Menu.countDocuments(),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: 'new' }),
      Menu.countDocuments({ isAvailable: false }),
      Feedback.find({ status: 'new' })
        .populate('userId', 'username email')
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
      Menu.find({ isAvailable: false })
        .populate('restaurantId', 'name')
        .sort({ updatedAt: -1 })
        .limit(3)
        .lean(),
      Feedback.find().select('status').lean(),
      Menu.find().select('normalizedCategory category primaryDishType dishTypes').lean(),
    ]);

    const feedbackStatusCounts = FEEDBACK_STATUSES.reduce((counts, status) => ({ ...counts, [status]: 0 }), {});
    feedbackStatusRows.forEach((item) => {
      const status = normalizeStatusKey(item.status);
      feedbackStatusCounts[status] += 1;
    });

    const menuGroupCounts = new Map();
    menuGroupSourceRows.forEach((menu) => {
      const label = getMenuGroupLabel(menu);
      menuGroupCounts.set(label, (menuGroupCounts.get(label) || 0) + 1);
    });
    const topMenuGroups = [...menuGroupCounts.entries()]
      .sort((first, second) => second[1] - first[1])
      .slice(0, 4)
      .map(([label, count]) => ({
        label,
        count,
        percentage: menuCount ? Math.round((count / menuCount) * 100) : 0,
      }));

    return successResponse(res, {
      restaurantCount,
      menuCount,
      feedbackCount,
      newFeedbackCount,
      unavailableMenuCount,
      recentNewFeedback,
      unavailableMenus,
      feedbackStatusCounts,
      topMenuGroups,
    });
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const listAdminRestaurants = async (req, res) => {
  try {
    const [restaurants, menuCountRows] = await Promise.all([
      Restaurant.find().sort({ updatedAt: -1 }).lean(),
      Menu.aggregate([
        { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
      ]),
    ]);
    const menuCounts = new Map(menuCountRows.map((row) => [String(row._id), row.count]));
    const restaurantsWithMenuCounts = restaurants.map((restaurant) => ({
      ...restaurant,
      menuCount: menuCounts.get(String(restaurant._id)) || 0,
    }));

    return successResponse(res, restaurantsWithMenuCounts);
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
    const restaurantCheck = await ensureRestaurantExists(req.body.restaurantId);
    if (restaurantCheck.error) return errorResponse(res, restaurantCheck.error, restaurantCheck.code);

    const menu = await Menu.create(normalizeMenuPayload(req.body));
    const populatedMenu = await menu.populate('restaurantId', 'name');
    return successResponse(res, populatedMenu, 'Menu created successfully', 201);
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};

export const updateAdminMenu = async (req, res) => {
  try {
    const payload = normalizeMenuPayload(req.body);
    const restaurantCheck = await ensureRestaurantExists(payload.restaurantId);
    if (restaurantCheck.error) return errorResponse(res, restaurantCheck.error, restaurantCheck.code);

    const menu = await Menu.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
      .populate('restaurantId', 'name');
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

const FEEDBACK_SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  rating_high: { rating: -1, createdAt: -1 },
  rating_low: { rating: 1, createdAt: -1 },
};

export const listAdminFeedback = async (req, res) => {
  try {
    const status = String(req.query.status || 'all');
    const sortKey = String(req.query.sort || 'newest');
    const query = FEEDBACK_STATUSES.includes(status) ? { status } : {};
    const sort = FEEDBACK_SORTS[sortKey] || FEEDBACK_SORTS.newest;

    const feedback = await Feedback.find(query).populate('userId', 'username email').sort(sort).limit(200).lean();
    return successResponse(res, feedback);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const updateAdminFeedbackStatus = async (req, res) => {
  try {
    const status = String(req.body.status || '').trim();
    if (!FEEDBACK_STATUSES.includes(status) || status === 'new') {
      return errorResponse(res, 'Invalid feedback status', 400);
    }

    const update = { status };
    if (typeof req.body.adminNote === 'string') update.adminNote = req.body.adminNote;

    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    ).populate('userId', 'username email');
    if (!feedback) return errorResponse(res, 'Feedback not found', 404);
    return successResponse(res, feedback, 'Feedback updated successfully');
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};
