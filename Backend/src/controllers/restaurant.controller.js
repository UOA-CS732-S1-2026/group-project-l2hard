import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.model.js';
import Menu from '../models/Menu.model.js';

// ==========================================
// Unified response format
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
// Helpers
// ==========================================

const parseBooleanQuery = (value) => {
    if (value === undefined) return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    return null;
};

const isValidCoordinates = (coordinates) => {
    return (
        Array.isArray(coordinates) &&
        coordinates.length === 2 &&
        coordinates.every(
            (item) => typeof item === 'number' && !Number.isNaN(item)
        )
    );
};

// ------------------------------------------
// API DESIGN: Restaurant list summary object
// ------------------------------------------
const serializeRestaurantSummary = (restaurant) => ({
    _id: restaurant._id,
    name: restaurant.name,
    location: {
        address: restaurant.location?.address ?? '',
        distanceFromCampus: restaurant.location?.distanceFromCampus ?? null
    },
    rating: restaurant.rating,
    priceRange: restaurant.priceRange,
    cuisineTypes: restaurant.cuisineTypes ?? [],
    isCampusVendor: restaurant.isCampusVendor,
    isAvailable: restaurant.isAvailable
});

// ------------------------------------------
// API DESIGN: Restaurant detail object
// ------------------------------------------
const serializeRestaurantDetail = (restaurant) => ({
    _id: restaurant._id,
    name: restaurant.name,
    location: {
        address: restaurant.location?.address ?? '',
        geo: restaurant.location?.geo ?? null,
        distanceFromCampus: restaurant.location?.distanceFromCampus ?? null,
        googleMapsUrl: restaurant.location?.googleMapsUrl ?? ''
    },
    cuisineTypes: restaurant.cuisineTypes ?? [],
    priceRange: restaurant.priceRange,
    rating: restaurant.rating,
    openingHours: restaurant.openingHours ?? [],
    isCampusVendor: restaurant.isCampusVendor,
    isAvailable: restaurant.isAvailable
});

// ------------------------------------------
// API DESIGN: Menu item object for restaurant menus
// ------------------------------------------
const serializeRestaurantMenuItem = (menu) => ({
    _id: menu._id,
    name: menu.name,
    category: menu.category,
    price: menu.price,
    rating: menu.rating,
    isAvailable: menu.isAvailable
});

// ==========================================
// API-DOCUMENTED FUNCTIONS
// These are the official endpoints that must
// strictly follow api_design.md
// ==========================================

/**
 * Get all restaurants
 * GET /api/restaurants
 *
 * Strictly follows api_design.md:
 * Query:
 * - keyword
 * - cuisine
 * - maxDistance
 * - priceRange
 * - isCampusVendor
 *
 * Notes:
 * - No pagination
 * - data is a direct array
 * - Must align with current schema
 */
export const getAllRestaurants = async (req, res) => {
    try {
        const {
            keyword,
            cuisine,
            maxDistance,
            priceRange,
            isCampusVendor
        } = req.query;

        const filter = {};

        // keyword -> search by restaurant name or address
        if (keyword && keyword.trim()) {
            const searchRegex = new RegExp(keyword.trim(), 'i');
            filter.$or = [
                { name: searchRegex },
                { 'location.address': searchRegex }
            ];
        }

        // cuisine -> map API query name to schema field cuisineTypes
        if (cuisine && cuisine.trim()) {
            filter.derivedCuisineTypes = cuisine.trim().toLowerCase();
        }

        // maxDistance -> schema field location.distanceFromCampus
        if (maxDistance !== undefined) {
            const distance = Number(maxDistance);
            if (Number.isNaN(distance) || distance < 0) {
                return errorResponse(res, 'Invalid maxDistance value', 400);
            }
            filter['location.distanceFromCampus'] = { $lte: distance };
        }

        // priceRange -> must match schema enum
        if (priceRange !== undefined) {
            const allowedPriceRanges = ['low', 'medium', 'high'];
            if (!allowedPriceRanges.includes(priceRange)) {
                return errorResponse(
                    res,
                    'priceRange must be one of: low, medium, high',
                    400
                );
            }
            filter.priceRange = priceRange;
        }

        // isCampusVendor -> boolean string query
        const campusVendorValue = parseBooleanQuery(isCampusVendor);
        if (campusVendorValue === null) {
            return errorResponse(
                res,
                'isCampusVendor must be true or false',
                400
            );
        }
        if (campusVendorValue !== undefined) {
            filter.isCampusVendor = campusVendorValue;
        }

        const restaurants = await Restaurant.find(filter);

        // Strictly follow api_design.md:
        // data should be an array, not { count, page, list }
        return successResponse(
            res,
            restaurants.map(serializeRestaurantSummary),
            'success'
        );
    } catch (error) {
        return errorResponse(res, 'Internal server error', 500);
    }
};

/**
 * Get restaurant by ID
 * GET /api/restaurants/:id
 *
 * Strictly follows api_design.md:
 * - returns a single restaurant detail object
 */
export const getRestaurantById = async (req, res) => {
    try {
        const { id } = req.params;

        // For documented read endpoints, return 404 if the resource
        // cannot be resolved as a valid restaurant
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        const restaurant = await Restaurant.findById(id);

        if (!restaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        return successResponse(
            res,
            serializeRestaurantDetail(restaurant),
            'success'
        );
    } catch (error) {
        return errorResponse(res, 'Internal server error', 500);
    }
};

/**
 * Get menus of a restaurant
 * GET /api/restaurants/:id/menus
 *
 * Strictly follows api_design.md:
 * Query:
 * - category (optional)
 *
 * Notes:
 * - data is a direct array
 * - no count/list wrapper
 */
export const getRestaurantMenus = async (req, res) => {
    try {
        const { id } = req.params;
        const { category } = req.query;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        const restaurant = await Restaurant.findById(id);
        if (!restaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        const filter = { restaurantId: id };

        // category is explicitly mentioned in api_design.md
        if (category && category.trim()) {
            filter.category = category.trim();
        }

        const menus = await Menu.find(filter);

        // Strictly follow api_design.md:
        // data should be an array
        return successResponse(
            res,
            menus.map(serializeRestaurantMenuItem),
            'success'
        );
    } catch (error) {
        return errorResponse(res, 'Internal server error', 500);
    }
};

// ==========================================
// NON-API-DOCUMENTED FUNCTIONS
// These functions are NOT part of the current
// api_design.md official Restaurant test scope.
// They are preserved as extension features.
// ==========================================

/**
 * EXTENSION FEATURE (NOT in api_design.md official Restaurant scope)
 * Search restaurants
 * GET /api/restaurants/search?q=xxx
 */
export const searchRestaurants = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || !q.trim()) {
            return errorResponse(res, 'Search query is required', 400);
        }

        const searchRegex = new RegExp(q.trim(), 'i');

        const restaurants = await Restaurant.find({
            $or: [
                { name: searchRegex },
                { cuisineTypes: { $in: [searchRegex] } },
                { 'location.address': searchRegex }
            ]
        });

        return successResponse(
            res,
            restaurants.map(serializeRestaurantSummary),
            'Restaurants search results fetched successfully'
        );
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};

/**
 * EXTENSION FEATURE (NOT in api_design.md official Restaurant scope)
 * Create restaurant
 * POST /api/restaurants
 *
 * Still must satisfy schema strictly.
 */
export const createRestaurant = async (req, res) => {
    try {
        const {
            name,
            location,
            cuisineTypes,
            priceRange,
            rating,
            openingHours,
            isCampusVendor,
            isAvailable
        } = req.body;

        // Required fields according to schema
        if (
            !name ||
            !location ||
            !Array.isArray(cuisineTypes) ||
            cuisineTypes.length === 0
        ) {
            return errorResponse(
                res,
                'Missing required fields: name, location, cuisineTypes',
                400
            );
        }

        if (
            !location.address ||
            !location.geo ||
            location.distanceFromCampus === undefined ||
            !location.googleMapsUrl
        ) {
            return errorResponse(
                res,
                'Missing required location fields: address, geo, distanceFromCampus, googleMapsUrl',
                400
            );
        }

        if (location.geo.type !== 'Point') {
            return errorResponse(res, 'location.geo.type must be "Point"', 400);
        }

        if (!isValidCoordinates(location.geo.coordinates)) {
            return errorResponse(
                res,
                'location.geo.coordinates must be [longitude, latitude]',
                400
            );
        }

        if (
            typeof location.distanceFromCampus !== 'number' ||
            Number.isNaN(location.distanceFromCampus) ||
            location.distanceFromCampus < 0
        ) {
            return errorResponse(
                res,
                'distanceFromCampus must be a non-negative number',
                400
            );
        }

        if (priceRange !== undefined) {
            const allowedPriceRanges = ['low', 'medium', 'high'];
            if (!allowedPriceRanges.includes(priceRange)) {
                return errorResponse(
                    res,
                    'priceRange must be one of: low, medium, high',
                    400
                );
            }
        }

        const existingRestaurant = await Restaurant.findOne({
            name: name.trim()
        });

        if (existingRestaurant) {
            return errorResponse(
                res,
                'Restaurant with this name already exists',
                409
            );
        }

        const newRestaurant = await Restaurant.create({
            name: name.trim(),
            location,
            cuisineTypes,
            priceRange,
            rating,
            openingHours,
            isCampusVendor,
            isAvailable
        });

        return successResponse(
            res,
            serializeRestaurantDetail(newRestaurant),
            'Restaurant created successfully',
            201
        );
    } catch (error) {
        if (error.code === 11000) {
            return errorResponse(
                res,
                'Restaurant with this name already exists',
                409
            );
        }

        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * EXTENSION FEATURE (NOT in api_design.md official Restaurant scope)
 * Update restaurant
 * PUT /api/restaurants/:id
 *
 * Still must satisfy schema strictly.
 */
export const updateRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        const updates = {};
        if (req.body.name !== undefined) updates.name = req.body.name;
        if (req.body.location !== undefined) updates.location = req.body.location;
        if (req.body.cuisineTypes !== undefined) updates.cuisineTypes = req.body.cuisineTypes;
        if (req.body.priceRange !== undefined) updates.priceRange = req.body.priceRange;
        if (req.body.rating !== undefined) updates.rating = req.body.rating;
        if (req.body.openingHours !== undefined) updates.openingHours = req.body.openingHours;
        if (req.body.isCampusVendor !== undefined) updates.isCampusVendor = req.body.isCampusVendor;
        if (req.body.isAvailable !== undefined) updates.isAvailable = req.body.isAvailable;

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();

            const existingRestaurant = await Restaurant.findOne({
                name: updates.name,
                _id: { $ne: id }
            });

            if (existingRestaurant) {
                return errorResponse(
                    res,
                    'Restaurant with this name already exists',
                    409
                );
            }
        }

        if (updates.priceRange !== undefined) {
            const allowedPriceRanges = ['low', 'medium', 'high'];
            if (!allowedPriceRanges.includes(updates.priceRange)) {
                return errorResponse(
                    res,
                    'priceRange must be one of: low, medium, high',
                    400
                );
            }
        }

        if (updates.location !== undefined) {
            const { geo, distanceFromCampus } = updates.location;

            if (geo !== undefined) {
                if (geo.type !== 'Point') {
                    return errorResponse(
                        res,
                        'location.geo.type must be "Point"',
                        400
                    );
                }
                if (!isValidCoordinates(geo.coordinates)) {
                    return errorResponse(
                        res,
                        'location.geo.coordinates must be [longitude, latitude]',
                        400
                    );
                }
            }

            if (distanceFromCampus !== undefined) {
                if (
                    typeof distanceFromCampus !== 'number' ||
                    Number.isNaN(distanceFromCampus) ||
                    distanceFromCampus < 0
                ) {
                    return errorResponse(
                        res,
                        'distanceFromCampus must be a non-negative number',
                        400
                    );
                }
            }
        }

        const updatedRestaurant = await Restaurant.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRestaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        return successResponse(
            res,
            serializeRestaurantDetail(updatedRestaurant),
            'Restaurant information updated successfully'
        );
    } catch (error) {
        if (error.code === 11000) {
            return errorResponse(
                res,
                'Restaurant with this name already exists',
                409
            );
        }

        const statusCode = error.name === 'ValidationError' ? 400 : 500;
        return errorResponse(res, error.message, statusCode);
    }
};

/**
 * EXTENSION FEATURE (NOT in api_design.md official Restaurant scope)
 * Delete restaurant
 * DELETE /api/restaurants/:id
 */
export const deleteRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return errorResponse(res, 'Invalid restaurant ID format', 400);
        }

        const deletedRestaurant = await Restaurant.findByIdAndDelete(id);

        if (!deletedRestaurant) {
            return errorResponse(res, 'Restaurant not found', 404);
        }

        await Menu.deleteMany({ restaurantId: id });

        return successResponse(
            res,
            null,
            'Restaurant and its menus deleted successfully'
        );
    } catch (error) {
        return errorResponse(res, error.message, 500);
    }
};
``