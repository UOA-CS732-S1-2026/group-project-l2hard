import mongoose from 'mongoose';
import Menu from '../models/Menu.model.js';
import Restaurant from '../models/Restaurant.model.js';
import UserProfile from '../models/UserProfile.model.js';
import { attachMenuImage } from '../services/menuImage.service.js';
import { MAJOR_CATEGORY_DEFINITIONS, attachMajorCategory, getMajorCategoryDefinition } from '../services/menuCategory.service.js';
import { MIN_RECOMMENDATION_PRICE, isAddonRecommendationItem } from '../services/menuRecommendationRules.service.js';
import { attachDistanceInfo, parseUserLocationFromRequest } from '../services/location.service.js';
import { scoreHomepageOffer, selectHomepageOfferBatch } from '../services/recommendation/contentBasedRecommendation.service.js';
import { attachOpenOnArrivalStatus, attachOpeningStatus } from '../services/openingHours.service.js';


const toPlainMenu = (menu) => {
    const plainMenu = typeof menu?.toObject === 'function' ? menu.toObject() : menu;
    return attachMajorCategory(attachMenuImage(plainMenu));
};

const getRestaurantIdValue = (menu = {}) => {
    const value = menu.restaurantId?._id || menu.restaurantId;
    return value ? String(value) : null;
};

const getProfileForRequest = async (req) => {
    if (!req.user?._id) return null;
    return UserProfile.findOne({ userId: req.user._id }).lean();
};

const normalizeBudgetValue = (value, fallback = null) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(0, Number(numeric.toFixed(2)));
};

const resolveHomepageBudgetRange = ({ query = {}, profile = null } = {}) => {
    const legacyBudget = normalizeBudgetValue(query.budget, null);
    const profileMinBudget = normalizeBudgetValue(profile?.defaultMinBudget, null);
    const profileMaxBudget = normalizeBudgetValue(profile?.defaultMaxBudget ?? profile?.defaultBudget, null);

    const requestedMinBudget = normalizeBudgetValue(query.minBudget, null);
    const requestedMaxBudget = normalizeBudgetValue(query.maxBudget, null);
    const minBudget = requestedMinBudget ?? profileMinBudget ?? MIN_RECOMMENDATION_PRICE + 1;
    const maxBudget = requestedMaxBudget ?? legacyBudget ?? profileMaxBudget ?? 15;

    if (maxBudget < minBudget) {
        return { minBudget: maxBudget, maxBudget: minBudget };
    }

    return { minBudget, maxBudget };
};

const resolveHomepageDistance = (value, fallback = 30) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
};

const parseExcludeIds = (value = '') =>
    String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

const shouldFilterHomepageOpenOnly = () => process.env.FORKCAST_RECOMMEND_OPEN_ONLY !== 'false';

const isOpenEligibleHomepageOffer = (offer = {}, { openOnly = shouldFilterHomepageOpenOnly() } = {}) => {
    if (!openOnly) return true;
    return offer?.isOpenNow === true && offer?.isOpenOnArrival === true;
};

const buildRestaurantMap = async ({ openOnly = shouldFilterHomepageOpenOnly() } = {}) => {
    const restaurants = await Restaurant.find({ isAvailable: true }).lean();
    const restaurantsWithStatus = restaurants.map((restaurant) => attachOpeningStatus(restaurant));
    const availableRestaurants = openOnly
        ? restaurantsWithStatus.filter((restaurant) => restaurant.isOpenNow === true)
        : restaurantsWithStatus;

    return new Map(availableRestaurants.map((restaurant) => [String(restaurant._id), restaurant]));
};

const buildMenuSuggestion = (offer) => {
    if (Number.isFinite(offer.price) && offer.price <= 12) {
        return `Budget-friendly option from ${offer.restaurantName}.`;
    }

    if (offer.imageUrl) {
        return `A visual match from ${offer.restaurantName}, based on the current menu data.`;
    }

    if (offer.isOpenNow) {
        return `Open now from ${offer.restaurantName}${offer.closesTodayAt ? ` until ${offer.closesTodayAt}` : ''}.`;
    }

    return `Available from ${offer.restaurantName} based on your filters.`;
};

const formatHomepageOffer = (menu, restaurant = null, userLocation = null) => {
    const plainMenu = toPlainMenu(menu);
    const distanceInfo = attachDistanceInfo({}, { userLocation, restaurant });
    const offer = {
        id: String(plainMenu._id || plainMenu.id),
        menuId: String(plainMenu._id || plainMenu.id),
        name: plainMenu.name,
        rawCategory: plainMenu.category,
        category: plainMenu.majorCategory,
        categoryLabel: plainMenu.majorCategoryLabel,
        categoryIcon: plainMenu.majorCategoryIcon,
        type: plainMenu.majorCategoryLabel || plainMenu.primaryDishType || plainMenu.category || 'Menu Item',
        price: Number(plainMenu.price),
        rating: plainMenu.rating,
        distanceMinutes: distanceInfo.distanceMinutes,
        distanceMeters: distanceInfo.distanceMeters,
        distanceKm: distanceInfo.distanceKm,
        distanceSource: distanceInfo.source,
        distanceLabel: distanceInfo.distanceLabel,
        restaurantName: restaurant?.name || plainMenu.restaurantName || 'Unknown Restaurant',
        googleMapsUrl: restaurant?.location?.googleMapsUrl || null,
        isOpenNow: restaurant?.isOpenNow ?? false,
        opensTodayAt: restaurant?.opensTodayAt ?? null,
        closesTodayAt: restaurant?.closesTodayAt ?? null,
        openingStatus: restaurant?.openingStatus ?? null,
        minutesUntilClose: restaurant?.minutesUntilClose ?? restaurant?.openingStatus?.minutesUntilClose ?? null,
        imageGroupKey: plainMenu.imageGroupKey,
        imageUrl: plainMenu.imageUrl,
        reasonTags: [
            plainMenu.majorCategoryLabel || 'Menu Item',
            Number(plainMenu.price) <= 12 ? 'Budget-friendly' : null,
        ].filter(Boolean),
    };

    return {
        ...offer,
        distance: offer.distanceLabel || (offer.distanceMinutes ? String(offer.distanceMinutes) + ' min walk' : 'Distance unknown'),
        suggestion: buildMenuSuggestion(offer),
    };
};

export const buildHomepageEligibleRecords = ({
    menus = [],
    restaurantById = new Map(),
    userLocation = null,
    selectedCategory = null,
    minBudget = MIN_RECOMMENDATION_PRICE + 1,
    maxBudget = 15,
    maxDistance = 30,
    requireOpenOnArrival = shouldFilterHomepageOpenOnly(),
} = {}) =>
    menus
        .map((menu) => {
            const categorizedMenu = toPlainMenu(menu);
            const restaurant = restaurantById.get(getRestaurantIdValue(categorizedMenu));
            if (!restaurant) return null;

            const baseOffer = formatHomepageOffer(categorizedMenu, restaurant, userLocation);
            const offer = attachOpenOnArrivalStatus(baseOffer, {
                travelMinutes: Number.isFinite(Number(baseOffer.distanceMinutes)) ? Number(baseOffer.distanceMinutes) : maxDistance,
            });
            return { categorizedMenu, restaurant, offer };
        })
        .filter(Boolean)
        .filter(({ categorizedMenu, offer }) => !isAddonRecommendationItem({ ...categorizedMenu, ...offer }))
        .filter(({ offer }) => {
            const price = Number(offer.price);
            if (!Number.isFinite(price)) return false;
            return price >= minBudget && price <= maxBudget;
        })
        .filter(({ offer }) => !requireOpenOnArrival || offer.isOpenOnArrival === true)
        .filter(({ offer }) => !selectedCategory || offer.category === selectedCategory)
        .filter(({ offer }) => {
            if (!Number.isFinite(maxDistance)) return true;

            const distanceMinutes = Number(offer.distanceMinutes);
            if (!Number.isFinite(distanceMinutes)) return true;

            return distanceMinutes <= maxDistance;
        });


/**
 * 获取所有菜单项
 * GET /api/menus
 * 支持按餐厅、分类、价格范围筛选
 */
export const getAllMenus = async (req, res) => {
    try {
        const { restaurantId, category, minPrice, maxPrice, isAvailable } = req.query;

        // 构建查询过滤器
        const filter = {};

        // 如果提供了餐厅ID筛选
        if (restaurantId) {
            filter.restaurantId = restaurantId;
        }

        // 按分类筛选
        if (category) {
            filter.category = category;
        }

        // 按价格范围筛选
        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseFloat(minPrice);
            if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        // 按可用性筛选
        if (isAvailable !== undefined) {
            filter.isAvailable = isAvailable === 'true';
        }

        // 从数据库查询菜单项，并关联餐厅信息
        const menus = await Menu.find(filter)
            .populate('restaurantId', 'name cuisineTypes rating') // 只获取餐厅的部分字段
            .sort({ rating: -1, price: 1 });

        const menusWithImages = menus.map(toPlainMenu);

        res.status(200).json({
            message: 'Menus fetched successfully',
            count: menusWithImages.length,
            menus: menusWithImages
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch menus',
            error: error.message
        });
    }
};

/**
 * 根据ID获取单个菜单项详情
 * GET /api/menus/:id
 */
export const getMenuById = async (req, res) => {
    try {
        const { id } = req.params;

        // 🔧 修复：验证 MongoDB ObjectId 格式
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }

        // 根据ID查询菜单项，并关联餐厅信息
        const menu = await Menu.findById(id).populate('restaurantId');

        if (!menu) {
            return res.status(404).json({
                message: 'Menu item not found'
            });
        }

        res.status(200).json({
            message: 'Menu fetched successfully',
            menu: toPlainMenu(menu)
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch menu',
            error: error.message
        });
    }
};

/**
 * 搜索菜单项（按菜品名称或分类）
 * GET /api/menus/search/query
 */
export const searchMenus = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({
                message: 'Search query is required'
            });
        }

        // 使用正则表达式进行模糊搜索
        const searchRegex = new RegExp(q, 'i');

        const menus = await Menu.find({
            $or: [
                { name: searchRegex },
                { category: searchRegex },
                { dishTypes: searchRegex }
            ]
        })
            .populate('restaurantId', 'name rating')
            .sort({ rating: -1 });

        const menusWithImages = menus.map(toPlainMenu);

        res.status(200).json({
            message: 'Search completed successfully',
            count: menusWithImages.length,
            menus: menusWithImages
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to search menus',
            error: error.message
        });
    }
};


/**
 * 获取首页大项分类选项
 * GET /api/menus/homepage/options
 */
export const getHomepageOptions = async (req, res) => {
    try {
        const [restaurantById, profile] = await Promise.all([
            buildRestaurantMap(),
            getProfileForRequest(req),
        ]);
        const { minBudget, maxBudget } = resolveHomepageBudgetRange({ query: req.query, profile });
        const maxDistance = resolveHomepageDistance(req.query.distance);
        const userLocation = parseUserLocationFromRequest(req);
        const menus = await Menu.find({ isAvailable: true })
            .select('restaurantId name displayName category normalizedCategory primaryDishType dishTypes proteinTags cuisineTags mealTags price imageGroupKey image_group_key isAddon isSide isMainDish')
            .lean();

        const openMenus = menus.filter((menu) => restaurantById.has(getRestaurantIdValue(menu)));
        const countByCategory = new Map();
        const eligibleRecords = buildHomepageEligibleRecords({
            menus: openMenus,
            restaurantById,
            userLocation,
            minBudget,
            maxBudget,
            maxDistance,
        });

        eligibleRecords.forEach(({ categorizedMenu }) => {
            if (categorizedMenu.majorCategoryIsFallback) return;
            countByCategory.set(
                categorizedMenu.majorCategory,
                (countByCategory.get(categorizedMenu.majorCategory) || 0) + 1
            );
        });

        const categoryOptions = MAJOR_CATEGORY_DEFINITIONS
            .map((definition) => ({
                id: definition.id,
                label: definition.label,
                icon: definition.icon,
                count: countByCategory.get(definition.id) || 0,
            }))
            .filter((option) => option.count > 0 && option.id !== 'salad_healthy' && option.label !== 'Salad')
            .sort((a, b) => b.count - a.count);

        const prices = openMenus
            .filter((menu) => !isAddonRecommendationItem(menu))
            .map((menu) => Number(menu.price))
            .filter((price) => Number.isFinite(price));

        res.status(200).json({
            message: 'Homepage options fetched successfully',
            categoryOptions,
            cuisineOptions: categoryOptions,
            budget: {
                min: Math.max(MIN_RECOMMENDATION_PRICE + 1, Math.floor(Math.min(...prices, MIN_RECOMMENDATION_PRICE + 1))),
                max: Math.max(30, Math.ceil(Math.max(...prices, 100))),
                default: 15,
                defaultMin: MIN_RECOMMENDATION_PRICE + 1,
                defaultMax: 15,
            },
            openOnly: shouldFilterHomepageOpenOnly(),
            distanceOptions: [
                { value: '5', label: 'Within 5 min' },
                { value: '10', label: 'Within 10 min' },
                { value: '15', label: 'Within 15 min' },
                { value: '20', label: 'Within 20 min' },
                { value: '25', label: 'Within 25 min' },
                { value: '30', label: 'Within 30 min' },
            ],
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch homepage options',
            error: error.message
        });
    }
};

/**
 * 获取首页推荐卡片
 * GET /api/menus/homepage/offers?category=noodles&minBudget=6&maxBudget=15&distance=10
 */
export const getHomepageOffers = async (req, res) => {
    try {
        const selectedCategory = req.query.category || req.query.cuisine;
        const { distance = 30 } = req.query;
        const userLocation = parseUserLocationFromRequest(req);
        const excludeIds = parseExcludeIds(req.query.excludeIds);
        const refreshSeed = Number(req.query.refreshSeed || 0);

        if (selectedCategory && !getMajorCategoryDefinition(selectedCategory)) {
            return res.status(400).json({
                message: 'Invalid category',
                validCategories: MAJOR_CATEGORY_DEFINITIONS.map((definition) => definition.id),
            });
        }

        const [restaurantById, profile] = await Promise.all([
            buildRestaurantMap(),
            getProfileForRequest(req),
        ]);
        const { minBudget, maxBudget } = resolveHomepageBudgetRange({ query: req.query, profile });
        const maxDistance = resolveHomepageDistance(distance);
        const menus = await Menu.find({
            isAvailable: true,
            price: {
                $gte: minBudget,
                $lte: maxBudget,
            },
        })
            .sort({ rating: -1, price: 1 })
            .limit(1000)
            .lean();

        const scoredOffers =
            buildHomepageEligibleRecords({
                menus,
                restaurantById,
                userLocation,
                selectedCategory,
                minBudget,
                maxBudget,
                maxDistance,
            })
                .map(({ categorizedMenu, restaurant, offer }) =>
                    scoreHomepageOffer({
                        menu: categorizedMenu,
                        restaurant,
                        offer,
                        profile,
                        selectedCategory,
                        minBudget,
                        maxBudget,
                        distance: maxDistance,
                    })
                );

        const openOnly = shouldFilterHomepageOpenOnly();
        const offers = selectHomepageOfferBatch({
            offers: scoredOffers.filter((offer) => isOpenEligibleHomepageOffer(offer, { openOnly })),
            limit: 10,
            excludeIds,
            refreshSeed,
        });

        res.status(200).json({
            message: 'Homepage offers fetched successfully',
            count: offers.length,
            offers,
            meta: {
                limit: 10,
                minBudget,
                maxBudget,
                excludedCount: excludeIds.length,
                exhausted: excludeIds.length > 0 && scoredOffers.length <= excludeIds.length + offers.length,
                openOnly,
            },
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch homepage offers',
            error: error.message
        });
    }
};


/**
 * 创建新菜单项
 * POST /api/menus
 * 需要验证的必填字段：restaurantId, name, category, price
 */
export const createMenu = async (req, res) => {
    try {
        const { restaurantId, name, category, price, rating, isAvailable } = req.body;

        // 验证必填字段
        if (!restaurantId || !name || !category || price === undefined) {
            return res.status(400).json({
                message: 'Missing required fields: restaurantId, name, category, price'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
            return res.status(400).json({
                message: 'Invalid restaurantId format'
            });
        }

        // 验证餐厅是否存在
        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            return res.status(404).json({
                message: 'Restaurant not found'
            });
        }

        // 验证价格是否为正数
        if (price < 0) {
            return res.status(400).json({
                message: 'Price must be a non-negative number'
            });
        }

        // 创建新菜单项
        const newMenu = new Menu({
            restaurantId,
            name,
            category,
            price,
            rating: rating || 3,
            isAvailable: isAvailable !== undefined ? isAvailable : true
        });

        // 保存到数据库
        const savedMenu = await newMenu.save();

        res.status(201).json({
            message: 'Menu created successfully',
            menu: savedMenu
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to create menu',
            error: error.message
        });
    }
};

/**
 * 更新菜单项
 * PUT /api
 * /menus/:id
 * 需要验证的字段：price必须为非负数
 */
export const updateMenu = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }
        const updates = req.body;

        // 如果更新了价格，验证价格是否有效
        if (updates.price !== undefined && updates.price < 0) {
            return res.status(400).json({
                message: 'Price must be a non-negative number'
            });
        }

        if (updates.restaurantId !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(updates.restaurantId)) {
                return res.status(400).json({
                    message: 'Invalid restaurantId format'
                });
            }

            const restaurant = await Restaurant.findById(updates.restaurantId);
            if (!restaurant) {
                return res.status(404).json({
                    message: 'Restaurant not found'
                });
            }
        }

        // 查找并更新菜单项
        const updatedMenu = await Menu.findByIdAndUpdate(
            id,
            updates,
            { new: true, runValidators: true }
        ).populate('restaurantId', 'name rating');

        if (!updatedMenu) {
            return res.status(404).json({
                message: 'Menu item not found'
            });
        }

        res.status(200).json({
            message: 'Menu updated successfully',
            menu: updatedMenu
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to update menu',
            error: error.message
        });
    }
};

/**
 * 删除菜单项
 * DELETE /api/menus/:id
 */
export const deleteMenu = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }
        // 查找并删除菜单项
        const deletedMenu = await Menu.findByIdAndDelete(id);

        if (!deletedMenu) {
            return res.status(404).json({
                message: 'Menu item not found'
            });
        }

        res.status(200).json({
            message: 'Menu deleted successfully',
            menu: deletedMenu
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete menu',
            error: error.message
        });
    }
};

/**
 * 按分类获取菜单项统计（用于分析）
 * GET /api/menus/stats/categories
 */
export const getCategoryStats = async (req, res) => {
    try {
        // 使用聚合管道统计各分类的菜品数量
        const stats = await Menu.aggregate([
            {
                $group: {
                    _id: '$category', // 按category分组
                    count: { $sum: 1 }, // 计算每个分类的数量
                    avgPrice: { $avg: '$price' }, // 计算平均价格
                    avgRating: { $avg: '$rating' } // 计算平均评分
                }
            },
            {
                $sort: { count: -1 } // 按数量降序排列
            }
        ]);

        res.status(200).json({
            message: 'Category statistics fetched successfully',
            stats
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch category statistics',
            error: error.message
        });
    }
};
