import mongoose from 'mongoose';
import Menu from '../models/Menu.model.js';
import Restaurant from '../models/Restaurant.model.js';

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

        res.status(200).json({
            message: 'Menus fetched successfully',
            count: menus.length,
            menus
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
            menu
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

        res.status(200).json({
            message: 'Search completed successfully',
            count: menus.length,
            menus
        });
    } catch (error) {
        res.status(500).json({
            message: 'Failed to search menus',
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
