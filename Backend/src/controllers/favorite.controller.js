import mongoose from "mongoose";
import Favorite from "../models/Favorite.model.js";
import Menu from "../models/Menu.model.js";

const successResponse = (res, data, msg = "success", code = 200) => {
    res.status(code).json({
        code,
        msg,
        data
    });
};

const errorResponse = (res, msg, code = 400) => {
    res.status(code).json({
        code,
        msg,
        data: null
    });
};

const serializeFavorite = (favorite) => ({
    _id: favorite._id,
    userId: favorite.userId,
    menuId: favorite.menuId,
    savedAt: favorite.savedAt
});

const serializeFavoriteListItem = (favorite) => {
    const menu = favorite.menuId;
    const restaurant = menu?.restaurantId;

    return {
        _id: favorite._id,
        savedAt: favorite.savedAt,
        menu: menu
            ? {
                _id: menu._id,
                restaurantId: restaurant?._id ?? menu.restaurantId,
                name: menu.name,
                category: menu.category,
                price: menu.price,
                rating: menu.rating,
                isAvailable: menu.isAvailable,
                restaurant: restaurant && restaurant.name
                    ? {
                        _id: restaurant._id,
                        name: restaurant.name,
                        priceRange: restaurant.priceRange,
                        location: {
                            distanceFromCampus:
                                restaurant.location?.distanceFromCampus ?? null
                        }
                    }
                    : null
            }
            : null
    };
};

/**
 * 添加收藏
 * POST /api/favorites
 */
export const addFavorite = async (req, res) => {
    try {
        const { menuId } = req.body;
        const userId = req.user._id;

        if (!menuId) {
            return errorResponse(res, "menuId is required");
        }

        if (!mongoose.Types.ObjectId.isValid(menuId)) {
            return errorResponse(res, "Invalid menuId format");
        }

        const menu = await Menu.findById(menuId);

        if (!menu) {
            return errorResponse(res, "Menu item not found", 404);
        }

        const existingFavorite = await Favorite.findOne({ userId, menuId });

        if (existingFavorite) {
            return errorResponse(res, "Menu item is already in favorites", 409);
        }

        const favorite = await Favorite.create({
            userId,
            menuId
        });

        return successResponse(
            res,
            serializeFavorite(favorite),
            "收藏成功"
        );
    } catch (error) {
        if (error.code === 11000) {
            return errorResponse(res, "Menu item is already in favorites", 409);
        }

        return errorResponse(res, error.message, 500);
    }
};

/**
 * 取消收藏
 * DELETE /api/favorites/:menuId
 */
export const removeFavorite = async (req, res) => {
    try {
        const { menuId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(menuId)) {
            return errorResponse(res, "Invalid menuId format");
        }

        const deletedFavorite = await Favorite.findOneAndDelete({
            userId,
            menuId
        });

        if (!deletedFavorite) {
            return errorResponse(res, "Favorite not found", 404);
        }

        return successResponse(res, null, "已取消收藏");
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * 获取我的收藏列表
 * GET /api/favorites
 */
export const getMyFavorites = async (req, res) => {
    try {
        const userId = req.user._id;

        const favorites = await Favorite.find({ userId })
            .sort({ savedAt: -1 })
            .populate({
                path: "menuId",
                select: "restaurantId name category price rating isAvailable",
                populate: {
                    path: "restaurantId",
                    select: "name priceRange location"
                }
            });

        return successResponse(
            res,
            favorites.map(serializeFavoriteListItem)
        );
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};
