import mongoose from "mongoose";
import Favorite from "../models/Favorite.model.js";
import Menu from "../models/Menu.model.js";
import Restaurant from "../models/Restaurant.model.js";
import { attachMenuImage } from "../services/menuImage.service.js";
import { attachMajorCategory } from "../services/menuCategory.service.js";

const successResponse = (res, data, msg = "success", code = 200) => {
  res.status(code).json({
    code,
    msg,
    data,
  });
};

const errorResponse = (res, msg, code = 400) => {
  res.status(code).json({
    code,
    msg,
    data: null,
  });
};

const toPlainMenu = (menu) => {
  const plainMenu = typeof menu?.toObject === "function" ? menu.toObject() : menu;
  return attachMajorCategory(attachMenuImage(plainMenu));
};

const serializeFavorite = (favorite) => ({
  _id: favorite._id,
  userId: favorite.userId,
  menuId: favorite.menuId?._id || favorite.menuId,
  savedAt: favorite.savedAt,
});

const serializeFavoriteListItem = (favorite) => {
  const snapshot = favorite.snapshot || {};
  const populatedMenu = favorite.menuId && typeof favorite.menuId === "object"
    ? toPlainMenu(favorite.menuId)
    : null;
  const populatedRestaurant = populatedMenu?.restaurantId &&
    typeof populatedMenu.restaurantId === "object"
    ? populatedMenu.restaurantId
    : null;
  const hasSnapshot = Boolean(snapshot.menuName);
  const menuId = populatedMenu?._id || favorite.menuId;
  const restaurantId =
    snapshot.restaurantId ||
    populatedRestaurant?._id ||
    populatedMenu?.restaurantId ||
    null;
  const restaurantName =
    snapshot.restaurantName ||
    populatedRestaurant?.name ||
    "";

  return {
    _id: favorite._id,
    savedAt: favorite.savedAt,
    menu: {
      _id: menuId,
      restaurantId,
      name: snapshot.menuName || populatedMenu?.name || "Saved menu item",
      category: snapshot.category || populatedMenu?.category || "",
      majorCategory: snapshot.majorCategory || populatedMenu?.majorCategory || null,
      majorCategoryLabel: snapshot.majorCategoryLabel || populatedMenu?.majorCategoryLabel || null,
      price: snapshot.price ?? populatedMenu?.price ?? null,
      rating: snapshot.rating ?? populatedMenu?.rating ?? null,
      isAvailable:
        typeof snapshot.isAvailable === "boolean" && hasSnapshot
          ? snapshot.isAvailable
          : populatedMenu?.isAvailable ?? true,
      imageUrl: snapshot.imageUrl || populatedMenu?.imageUrl || "",
      imageGroupKey: snapshot.imageGroupKey || populatedMenu?.imageGroupKey || "",
      restaurant: restaurantName
        ? {
            _id: restaurantId,
            name: restaurantName,
            priceRange: snapshot.priceRange || populatedRestaurant?.priceRange || "",
            location: {
              distanceFromCampus:
                snapshot.distanceFromCampus ??
                parseDistanceValue(populatedRestaurant?.location?.distanceFromCampus) ??
                null,
            },
          }
        : null,
    },
  };
};

const normalizeText = (value = "") => String(value).trim().toLowerCase();

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseDistanceValue = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;

  const str = String(value).trim();

  if (!str) return null;

  const kmMatch = str.match(/([\d.]+)\s*km/i);
  if (kmMatch) {
    return `${kmMatch[1]} km`;
  }

  const mMatch = str.match(/([\d.]+)\s*m\b/i);
  if (mMatch) {
    return `${mMatch[1]} m`;
  }

  return str;
};

const resolveMenu = async ({ menuId, menuName, restaurantName }) => {
  if (menuId && mongoose.Types.ObjectId.isValid(menuId)) {
    const directMenu = await Menu.findById(menuId).populate(
      "restaurantId",
      "name priceRange location"
    );
    if (directMenu) {
      return directMenu;
    }
  }

  if (!menuName) {
    return null;
  }

  const candidates = await Menu.find({
    name: { $regex: new RegExp(`^${escapeRegex(menuName)}$`, "i") },
  }).populate("restaurantId", "name priceRange location");

  if (!candidates.length) {
    return null;
  }

  if (!restaurantName) {
    return candidates[0];
  }

  const normalizedRestaurantName = normalizeText(restaurantName);

  const matched = candidates.find(
    (menu) => normalizeText(menu.restaurantId?.name) === normalizedRestaurantName
  );

  return matched || candidates[0];
};

const resolveRestaurantByName = async (restaurantName) => {
  if (!restaurantName) return null;

  const exact = await Restaurant.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(restaurantName)}$`, "i") },
  }).lean();

  if (exact) return exact;

  const loose = await Restaurant.findOne({
    name: { $regex: new RegExp(escapeRegex(restaurantName), "i") },
  }).lean();

  return loose || null;
};

const buildSnapshot = async (menuDoc, fallbackRestaurantName = "") => {
  const menu = toPlainMenu(menuDoc);
  let restaurant = menu?.restaurantId || null;

  if (!restaurant && fallbackRestaurantName) {
    restaurant = await resolveRestaurantByName(fallbackRestaurantName);
  }

  return {
    menuName: menu?.name || "",
    category: menu?.category || "",
    majorCategory: menu?.majorCategory || "",
    majorCategoryLabel: menu?.majorCategoryLabel || "",
    price: menu?.price ?? null,
    rating: menu?.rating ?? null,
    isAvailable:
      typeof menu?.isAvailable === "boolean" ? menu.isAvailable : true,
    imageUrl: menu?.imageUrl || "",
    imageGroupKey: menu?.imageGroupKey || "",
    restaurantId: restaurant?._id || null,
    restaurantName:
      restaurant?.name ||
      fallbackRestaurantName ||
      "",
    priceRange: restaurant?.priceRange || "",
    distanceFromCampus: parseDistanceValue(
      restaurant?.location?.distanceFromCampus ?? null
    ),
  };
};

/**
 * 添加收藏
 * POST /api/favorites
 */
export const addFavorite = async (req, res) => {
  try {
    const { menuId, menuName, restaurantName } = req.body;
    const userId = req.user._id;

    if (!menuId && !menuName) {
      return errorResponse(res, "menuId or menuName is required");
    }

    if (menuId && !mongoose.Types.ObjectId.isValid(menuId)) {
      return errorResponse(res, "Invalid menuId format");
    }

    const menu = await resolveMenu({ menuId, menuName, restaurantName });

    if (!menu) {
      return errorResponse(res, "Menu item not found", 404);
    }

    const existingFavorite = await Favorite.findOne({
      userId,
      menuId: menu._id,
    });

    if (existingFavorite) {
      return errorResponse(res, "Menu item is already in favorites", 409);
    }

    const favorite = await Favorite.create({
      userId,
      menuId: menu._id,
      snapshot: await buildSnapshot(menu, restaurantName),
    });

    return successResponse(res, serializeFavorite(favorite), "收藏成功");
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
      menuId,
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
        populate: {
          path: "restaurantId",
          select: "name priceRange location",
        },
      })
      .lean();

    const serialized = favorites.map(serializeFavoriteListItem);

    return successResponse(res, serialized);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};
