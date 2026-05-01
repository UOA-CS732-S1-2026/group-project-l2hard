import mongoose from 'mongoose';
import Menu from '../models/Menu.model.js';
import Restaurant from '../models/Restaurant.model.js';

// ==========================================
// 统一响应格式
// ==========================================
const successResponse = (res, data, msg = 'success', code = 200) => {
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
// 序列化菜单对象（基础字段）
// ==========================================
const serializeMenuItem = (menu) => ({
    _id: menu._id,
    restaurantId: menu.restaurantId,
    name: menu.name,
    category: menu.category,
    price: menu.price,
    rating: menu.rating,
    isAvailable: menu.isAvailable
});

/**
 * 获取单个菜单详情
 * GET /api/menus/:id
 * 基础功能
 */
export const getMenuById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Menu item not found', 404);
        }

        const menu = await Menu.findById(id);

        if (!menu) {
            return errorResponse(res, 'Menu item not found', 404);
        }

        return successResponse(res, serializeMenuItem(menu), 'success');
    } catch (error) {
        return errorResponse(res, 'Internal server error', 500);
    }
};

/**
 * 创建菜单
 * POST /api/menus
 * 基础功能（管理员）
 */
export const createMenu = async (req, res) => {
    try {
        const { restaurantId, name, category, price, rating, isAvailable } = req.body;

        // 必填字段校验
        if (!restaurantId || !name || !category || price === undefined) {
            return errorResponse(
                res,
                'Missing required fields: restaurantId, name, category, price',
                400
            );
        }

        // restaurantId 格式校验
        if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
            return errorResponse(res, 'Invalid restaurantId format', 400);
        }

        // 检查餐厅是否存在
        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        // 价格校验
        if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
            return errorResponse(res, 'price must be a non-negative number', 400);
        }

        const newMenu = await Menu.create({
            restaurantId,
            name,
            category,
            price,
            rating,
            isAvailable
        });

        return successResponse(
            res,
            serializeMenuItem(newMenu),
            'Menu created successfully',
            201
        );
    } catch (error) {
        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * 更新菜单
 * PUT /api/menus/:id
 * 基础功能（管理员）
 */
export const updateMenu = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid menu ID format', 400);
        }

        const updates = { ...req.body };

        // 如果更新 restaurantId，需要校验
        if (updates.restaurantId !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(updates.restaurantId)) {
                return errorResponse(res, 'Invalid restaurantId format', 400);
            }

            const restaurant = await Restaurant.findById(updates.restaurantId);
            if (!restaurant) {
                return errorResponse(res, 'Restaurant not found', 404);
            }
        }

        // 如果更新 price，需要校验
        if (updates.price !== undefined) {
            if (
                typeof updates.price !== 'number' ||
                Number.isNaN(updates.price) ||
                updates.price < 0
            ) {
                return errorResponse(res, 'price must be a non-negative number', 400);
            }
        }

        const updatedMenu = await Menu.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedMenu) {
            return errorResponse(res, 'Menu item not found', 404);
        }

        return successResponse(
            res,
            serializeMenuItem(updatedMenu),
            'Menu updated successfully'
        );
    } catch (error) {
        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * 删除菜单
 * DELETE /api/menus/:id
 * 基础功能（管理员）
 */
export const deleteMenu = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid menu ID format', 400);
        }

        const deletedMenu = await Menu.findByIdAndDelete(id);

        if (!deletedMenu) {
            return errorResponse(res, 'Menu item not found', 404);
        }

        return successResponse(res, null, 'Menu deleted successfully');
    } catch (error) {
        return errorResponse(res, 'Internal server error', 500);
    }
};