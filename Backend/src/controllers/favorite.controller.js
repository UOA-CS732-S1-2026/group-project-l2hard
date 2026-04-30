import mongoose from "mongoose";
import Favorite from "../models/Favorite.model.js";
import Restaurant from "../models/Restaurant.model.js";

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
    restaurantId: favorite.restaurantId,
    savedAt: favorite.savedAt
});

const serializeFavoriteListItem = (favorite) => {
    const restaurant = favorite.restaurantId;

    return {
        _id: favorite._id,
        savedAt: favorite.savedAt,
        restaurant: restaurant
            ? {
                _id: restaurant._id,
                name: restaurant.name,
                rating: restaurant.rating,
                priceRange: restaurant.priceRange,
                location: {
                    distanceFromCampus: restaurant.location?.distanceFromCampus ?? null
                }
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
        const { restaurantId } = req.body;
        const userId = req.user._id;

        if (!restaurantId) {
            return errorResponse(res, "restaurantId is required");
        }

        if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
            return errorResponse(res, "Invalid restaurantId format");
        }

        const restaurant = await Restaurant.findById(restaurantId);

        if (!restaurant) {
            return errorResponse(res, "Restaurant not found", 404);
        }

        const existingFavorite = await Favorite.findOne({ userId, restaurantId });

        if (existingFavorite) {
            return errorResponse(res, "Restaurant is already in favorites", 409);
        }

        const favorite = await Favorite.create({
            userId,
            restaurantId
        });

        return successResponse(
            res,
            serializeFavorite(favorite),
            "收藏成功"
        );
    } catch (error) {
        if (error.code === 11000) {
            return errorResponse(res, "Restaurant is already in favorites", 409);
        }

        return errorResponse(res, error.message, 500);
    }
};

/**
 * 取消收藏
 * DELETE /api/favorites/:restaurantId
 */
export const removeFavorite = async (req, res) => {
    try {
        const { restaurantId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
            return errorResponse(res, "Invalid restaurantId format");
        }

        const deletedFavorite = await Favorite.findOneAndDelete({
            userId,
            restaurantId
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
            .populate("restaurantId", "name rating priceRange location");

        return successResponse(
            res,
            favorites.map(serializeFavoriteListItem)
        );
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};
