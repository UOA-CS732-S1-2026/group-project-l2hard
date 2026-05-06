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
      menuGroupRows,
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
      Feedback.aggregate([
        {
          $project: {
            status: {
              $cond: [{ $in: ['$status', FEEDBACK_STATUSES] }, '$status', 'new'],
            },
          },
        },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Menu.aggregate([
        {
          $project: {
            groupLabel: {
              $ifNull: ['$normalizedCategory', { $ifNull: ['$category', 'Uncategorized'] }],
            },
          },
        },
        {
          $group: {
            _id: '$groupLabel',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 4 },
      ]),
    ]);

    const feedbackStatusCounts = FEEDBACK_STATUSES.reduce((counts, status) => {
      const row = feedbackStatusRows.find((item) => item._id === status);
      return { ...counts, [status]: row?.count || 0 };
    }, {});
    const topMenuGroups = menuGroupRows.map((item) => ({
      label: item._id || 'Uncategorized',
      count: item.count,
      percentage: menuCount ? Math.round((item.count / menuCount) * 100) : 0,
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
