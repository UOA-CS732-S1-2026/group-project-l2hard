import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.model.js';
import Menu from '../models/Menu.model.js';

/**
 * 获取所有餐厅
 * GET /api/restaurants
 * 支持筛选和排序
 */
export const getAllRestaurants = async (req, res) => {
    try {
        const { priceRange, cuisineType, isCampusVendor, isAvailable } = req.query;

        // 构建查询过滤器
        const filter = {};

        // 如果提供了价格范围筛选
        if (priceRange) {
            filter.priceRange = priceRange;
        }

        // 如果提供了菜系筛选
        if (cuisineType) {
            filter.cuisineTypes = { $in: [cuisineType] };
        }

        // 如果提供了校园商家筛选
        if (isCampusVendor !== undefined) {
            filter.isCampusVendor = isCampusVendor === 'true';
        }

        // 如果提供了可用性筛选
        if (isAvailable !== undefined) {
            filter.isAvailable = isAvailable === 'true';
        }

        // 从数据库查询餐厅并按创建时间排序
        const restaurants = await Restaurant.find(filter).sort({ createdAt: -1 });

        res.status(200).json({
            message: 'Restaurants fetched successfully',
            count: restaurants.length,
            restaurants
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch restaurants',
            error: error.message
        });
    }
};

/**
 * 根据ID获取单个餐厅详情
 * GET /api/restaurants/:id
 */
export const getRestaurantById = async (req, res) => {
    try {
        const { id } = req.params;

        // 🔧 修复：验证 MongoDB ObjectId 格式，避免 500 错误
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }

        // 根据ID查询餐厅
        const restaurant = await Restaurant.findById(id);

        if (!restaurant) {
            return res.status(404).json({
                message: 'Restaurant not found'
            });
        }

        res.status(200).json({
            message: 'Restaurant fetched successfully',
            restaurant
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch restaurant',
            error: error.message
        });
    }
};

/**
 * 搜索餐厅（按名称或菜系）
 * GET /api/restaurants/search/query
 */
export const searchRestaurants = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({
                message: 'Search query is required'
            });
        }

        // 使用正则表达式进行模糊搜索
        const searchRegex = new RegExp(q, 'i'); // 'i' 表示不区分大小写

        const restaurants = await Restaurant.find({
            $or: [
                { name: searchRegex },
                { cuisineTypes: searchRegex }
            ]
        }).sort({ rating: -1 });

        res.status(200).json({
            message: 'Search completed successfully',
            count: restaurants.length,
            restaurants
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to search restaurants',
            error: error.message
        });
    }
};

/**
 * 获取餐厅的所有菜单项
 * GET /api/restaurants/:id/menus
 * 关键功能：获取某个餐厅的所有菜品
 */
export const getRestaurantMenus = async (req, res) => {
    try {
        const { id } = req.params;
        const { category, maxPrice, isAvailable } = req.query;

        // 检查餐厅是否存在
        const restaurant = await Restaurant.findById(id);
        if (!restaurant) {
            return res.status(404).json({
                message: 'Restaurant not found'
            });
        }

        // 构建菜单查询过滤器
        const filter = { restaurantId: id };

        // 按菜系分类筛选
        if (category) {
            filter.category = category;
        }

        // 按最高价格筛选
        if (maxPrice) {
            filter.price = { $lte: parseFloat(maxPrice) };
        }

        // 按可用性筛选
        if (isAvailable !== undefined) {
            filter.isAvailable = isAvailable === 'true';
        }

        // 从数据库查询菜单
        const menus = await Menu.find(filter).sort({ rating: -1, price: 1 });

        res.status(200).json({
            message: 'Restaurant menus fetched successfully',
            restaurantName: restaurant.name,
            count: menus.length,
            menus
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch restaurant menus',
            error: error.message
        });
    }
};

/**
 * 创建新餐厅（管理员功能）
 * POST /api/restaurants
 * 需要验证的必填字段：name, location, cuisineTypes
 */
export const createRestaurant = async (req, res) => {
    try {
        const { name, location, cuisineTypes, priceRange, rating, openingHours, isCampusVendor } = req.body;

        // 验证必填字段
        if (!name || !location || !cuisineTypes || cuisineTypes.length === 0) {
            return res.status(400).json({
                message: 'Missing required fields: name, location, cuisineTypes'
            });
        }

        // 检查餐厅名称是否已存在
        const existingRestaurant = await Restaurant.findOne({ name });
        if (existingRestaurant) {
            return res.status(409).json({
                message: 'Restaurant with this name already exists'
            });
        }

        // 创建新餐厅
        const newRestaurant = new Restaurant({
            name,
            location,
            cuisineTypes,
            priceRange: priceRange || 'low',
            rating: rating || 3,
            openingHours: openingHours || [],
            isCampusVendor: isCampusVendor || false
        });

        // 保存到数据库
        const savedRestaurant = await newRestaurant.save();

        res.status(201).json({
            message: 'Restaurant created successfully',
            restaurant: savedRestaurant
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to create restaurant',
            error: error.message
        });
    }
};


/**
 * 更新餐厅信息
 * PUT /api/restaurants/:id
 */

export const updateRestaurant = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }

        const updates = req.body;

        // 查找并更新餐厅
        const updatedRestaurant = await Restaurant.findByIdAndUpdate(
            id,
            updates,
            { new: true, runValidators: true } // 返回更新后的数据，并运行schema验证器
        );

        if (!updatedRestaurant) {
            return res.status(404).json({
                message: 'Restaurant not found'
            });
        }

        res.status(200).json({
            message: 'Restaurant updated successfully',
            restaurant: updatedRestaurant
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to update restaurant',
            error: error.message
        });
    }
};

/**
 * 删除餐厅
 * DELETE 
 * /api/restaurants/:id
 * 删除餐厅及其所有菜单项（级联删除）
 */
export const deleteRestaurant = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid ID format'
            });
        }
        // 查找并删除餐厅
        const deletedRestaurant = await Restaurant.findByIdAndDelete(id);

        if (!deletedRestaurant) {
            return res.status(404).json({
                message: 'Restaurant not found'
            });
        }

        // 删除该餐厅的所有菜单项（级联删除）
        await Menu.deleteMany({ restaurantId: id });

        res.status(200).json({
            message: 'Restaurant and its menus deleted successfully',
            restaurant: deletedRestaurant
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete restaurant',
            error: error.message
        });
    }
};
