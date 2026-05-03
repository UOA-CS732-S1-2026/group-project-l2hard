import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.model.js';
import Menu from '../models/Menu.model.js';
import Feedback from '../models/Feedback.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
    res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
    res.status(code).json({ code, msg, data: null });

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const normalizeRestaurantPayload = (body = {}) => {
    const location = body.location || {};
    const lat = body.lat ?? location?.lat ?? location?.geo?.coordinates?.[1];
    const lng = body.lng ?? location?.lng ?? location?.geo?.coordinates?.[0];

    return {
        name: body.name,
        location: {
            address: body.address ?? location.address ?? '',
            distanceFromCampus: Number(body.distanceFromCampus ?? location.distanceFromCampus ?? 0),
            googleMapsUrl: body.googleMapsUrl ?? location.googleMapsUrl ?? '',
            geo: {
                type: 'Point',
                coordinates: [Number(lng || 0), Number(lat || 0)],
            },
        },
        cuisineTypes: Array.isArray(body.cuisineTypes) ? body.cuisineTypes : String(body.cuisineTypes || '').split(',').map((item) => item.trim()).filter(Boolean),
        priceRange: body.priceRange || 'medium',
        rating: body.rating === undefined ? 3 : Number(body.rating),
        openingHours: Array.isArray(body.openingHours) ? body.openingHours : [],
        isCampusVendor: Boolean(body.isCampusVendor),
        isAvailable: body.isAvailable === undefined ? true : Boolean(body.isAvailable),
    };
};

const normalizeMenuPayload = (body = {}) => ({
    restaurantId: body.restaurantId,
    name: body.name,
    category: body.category,
    price: body.price === undefined ? undefined : Number(body.price),
    rating: body.rating === undefined ? 3 : Number(body.rating),
    isAvailable: body.isAvailable === undefined ? true : Boolean(body.isAvailable),
    normalizedCategory: body.normalizedCategory ?? null,
    primaryDishType: body.primaryDishType ?? null,
    dishTypes: Array.isArray(body.dishTypes) ? body.dishTypes : [],
    proteinTags: Array.isArray(body.proteinTags) ? body.proteinTags : [],
    cuisineTags: Array.isArray(body.cuisineTags) ? body.cuisineTags : [],
    mealTags: Array.isArray(body.mealTags) ? body.mealTags : [],
    searchText: body.searchText ?? '',
});

export const getAdminDashboard = async (_req, res) => {
    try {
        const [restaurantCount, menuCount, feedbackCount, newFeedbackCount, unavailableMenuCount] = await Promise.all([
            Restaurant.countDocuments(),
            Menu.countDocuments(),
            Feedback.countDocuments(),
            Feedback.countDocuments({ status: 'new' }),
            Menu.countDocuments({ isAvailable: false }),
        ]);

        return successResponse(res, {
            restaurantCount,
            menuCount,
            feedbackCount,
            newFeedbackCount,
            unavailableMenuCount,
        });
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load dashboard', 500);
    }
};

export const listAdminRestaurants = async (req, res) => {
    try {
        const { keyword, isAvailable } = req.query;
        const filter = {};
        if (keyword) filter.name = new RegExp(String(keyword).trim(), 'i');
        if (isAvailable !== undefined) filter.isAvailable = String(isAvailable) === 'true';
        const restaurants = await Restaurant.find(filter).sort({ updatedAt: -1 }).lean();
        return successResponse(res, restaurants);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load restaurants', 500);
    }
};

export const createAdminRestaurant = async (req, res) => {
    try {
        const payload = normalizeRestaurantPayload(req.body);
        if (!payload.name || !payload.location.address || !payload.cuisineTypes.length) {
            return errorResponse(res, 'name, address and cuisineTypes are required', 400);
        }
        const restaurant = await Restaurant.create(payload);
        return successResponse(res, restaurant, 'Restaurant created successfully', 201);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to create restaurant', 500);
    }
};

export const updateAdminRestaurant = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Restaurant not found', 404);
        const payload = normalizeRestaurantPayload(req.body);
        const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
        if (!restaurant) return errorResponse(res, 'Restaurant not found', 404);
        return successResponse(res, restaurant, 'Restaurant updated successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to update restaurant', 500);
    }
};

export const disableAdminRestaurant = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Restaurant not found', 404);
        const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { isAvailable: false }, { new: true });
        if (!restaurant) return errorResponse(res, 'Restaurant not found', 404);
        return successResponse(res, restaurant, 'Restaurant disabled successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to disable restaurant', 500);
    }
};

export const listAdminMenus = async (req, res) => {
    try {
        const { keyword, restaurantId, category, isAvailable } = req.query;
        const filter = {};
        if (keyword) filter.name = new RegExp(String(keyword).trim(), 'i');
        if (restaurantId && isObjectId(restaurantId)) filter.restaurantId = restaurantId;
        if (category) filter.category = category;
        if (isAvailable !== undefined) filter.isAvailable = String(isAvailable) === 'true';
        const menus = await Menu.find(filter).populate('restaurantId', 'name cuisineTypes rating location').sort({ updatedAt: -1 }).lean();
        return successResponse(res, menus);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load menus', 500);
    }
};

export const createAdminMenu = async (req, res) => {
    try {
        const payload = normalizeMenuPayload(req.body);
        if (!isObjectId(payload.restaurantId) || !payload.name || !payload.category || payload.price === undefined) {
            return errorResponse(res, 'restaurantId, name, category and price are required', 400);
        }
        const menu = await Menu.create(payload);
        return successResponse(res, menu, 'Menu created successfully', 201);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to create menu', 500);
    }
};

export const updateAdminMenu = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Menu not found', 404);
        const payload = normalizeMenuPayload(req.body);
        const menu = await Menu.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
        if (!menu) return errorResponse(res, 'Menu not found', 404);
        return successResponse(res, menu, 'Menu updated successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to update menu', 500);
    }
};

export const disableAdminMenu = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Menu not found', 404);
        const menu = await Menu.findByIdAndUpdate(req.params.id, { isAvailable: false }, { new: true });
        if (!menu) return errorResponse(res, 'Menu not found', 404);
        return successResponse(res, menu, 'Menu disabled successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to disable menu', 500);
    }
};

export const listAdminFeedback = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status ? { status } : {};
        const feedback = await Feedback.find(filter).populate('userId', 'username email').sort({ createdAt: -1 }).lean();
        return successResponse(res, feedback);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load feedback', 500);
    }
};

export const updateFeedbackStatus = async (req, res) => {
    try {
        const allowed = ['new', 'reviewed', 'resolved', 'ignored'];
        const { status } = req.body || {};
        if (!allowed.includes(status)) return errorResponse(res, 'Invalid feedback status', 400);
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Feedback not found', 404);
        const feedback = await Feedback.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!feedback) return errorResponse(res, 'Feedback not found', 404);
        return successResponse(res, feedback, 'Feedback status updated successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to update feedback status', 500);
    }
};

export const updateFeedbackNote = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Feedback not found', 404);
        const feedback = await Feedback.findByIdAndUpdate(req.params.id, { adminNote: req.body?.adminNote || '' }, { new: true });
        if (!feedback) return errorResponse(res, 'Feedback not found', 404);
        return successResponse(res, feedback, 'Feedback note updated successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to update feedback note', 500);
    }
};
