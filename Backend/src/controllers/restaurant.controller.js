import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.model.js';
import Menu from '../models/Menu.model.js';

// ==========================================
// 统一响应格式 (与 auth/profile 保持一致)
// ==========================================
const successResponse = (res, data, msg = "success", code = 200) => {
    return res.status(code).json({
        code,
        msg,
        data
    });
};

const errorResponse = (res, msg, code = 400) => {
    return res.status(code).json({
        code,
        msg,
        data: null
    });
};

// ==========================================
// 餐厅业务逻辑
// ==========================================

/**
 * 获取所有餐厅
 * GET /api/restaurants
 * 支持筛选、排序和基础分页
 */
export const getAllRestaurants = async (req, res) => {
    try {
        const { priceRange, cuisineType, isCampusVendor, isAvailable, page = 1, limit = 50 } = req.query;

        // 构建查询过滤器
        const filter = {};

        if (priceRange) filter.priceRange = priceRange;
        if (cuisineType) filter.cuisineTypes = { $in: [cuisineType] };
        if (isCampusVendor !== undefined) filter.isCampusVendor = isCampusVendor === 'true';
        if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

        // 计算分页参数
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // 从数据库查询餐厅，增加 limit 和 skip 以防数据量过大
        const restaurants = await Restaurant.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        return successResponse(res, {
            count: restaurants.length,
            page: parseInt(page),
            list: restaurants
        }, 'restaurants fetched successfully');
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * 搜索餐厅
 * GET /api/restaurants/search?q=xxx
 */
export const searchRestaurants = async (req, res) => {
    try {
        const { q, page = 1, limit = 50 } = req.query;
        if (!q) {
            return errorResponse(res, "Search query is required", 400);
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const searchRegex = new RegExp(q, 'i');
        
        const restaurants = await Restaurant.find({
            $or: [
                { name: searchRegex },
                { cuisineTypes: { $in: [searchRegex] } },
                { "location.address": searchRegex }
            ]
        })
        .skip(skip)
        .limit(parseInt(limit));

        return successResponse(res, {
            count: restaurants.length,
            page: parseInt(page),
            list: restaurants
        }, 'Restaurants search results fetched successfully');
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * 获取单个餐厅
 * GET /api/restaurants/:id
 */
export const getRestaurantById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        const restaurant = await Restaurant.findById(id);

        if (!restaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        return successResponse(res, restaurant, 'Restaurant details fetched successfully');
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * 创建餐厅
 * POST /api/restaurants
 */
export const createRestaurant = async (req, res) => {
    try {
        const newRestaurant = await Restaurant.create(req.body);
        return successResponse(res, newRestaurant, 'Restaurant created successfully', 201);
    } catch (error) {
        // Mongoose 校验失败通常是 400 错误
        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * 更新餐厅
 * PUT /api/restaurants/:id
 */
export const updateRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        const updatedRestaurant = await Restaurant.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true
        });

        if (!updatedRestaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        return successResponse(res, updatedRestaurant, 'Restaurant information updated successfully');
    } catch (error) {
        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * 删除餐厅
 * DELETE /api/restaurants/:id
 * 删除餐厅及其所有菜单项（级联删除）
 */
export const deleteRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        // 查找并删除餐厅
        const deletedRestaurant = await Restaurant.findByIdAndDelete(id);

        if (!deletedRestaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        // 删除该餐厅的所有菜单项（级联删除）
        await Menu.deleteMany({ restaurantId: id });

        return successResponse(res, null, 'Restaurant and its menus deleted successfully');
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * 获取某个餐厅的所有菜单
 * GET /api/restaurants/:id/menus
 */
export const getRestaurantMenus = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        const menus = await Menu.find({ restaurantId: id }).sort({ category: 1 });
        
        return successResponse(res, {
            count: menus.length,
            list: menus
        }, 'Menus fetched successfully');
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};