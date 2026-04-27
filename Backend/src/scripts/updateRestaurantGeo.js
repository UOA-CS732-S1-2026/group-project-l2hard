import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.model.js";
import { RESTAURANT_GEO_UPDATES } from "../data/restaurantGeoUpdates.js";

/**
 * Updates existing Restaurant documents with geolocation data.
 *
 * Why this script exists:
 * - The current restaurant.json has Google Maps URLs but no usable geo coordinates.
 * - The Restaurant model already expects MongoDB GeoJSON:
 *   location.geo = { type: "Point", coordinates: [lng, lat] }
 * - Homepage and Chat can use this data later to calculate distance from the user's GPS location.
 *
 * Run:
 *   cd Backend
 *   npm run restaurants:geo
 *
 * Dry run:
 *   cd Backend
 *   npm run restaurants:geo -- --dry-run
 */

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");

function validateCoordinate(value, label, restaurantName) {
    if (typeof value !== "number" || Number.isNaN(value)) {
        throw new Error(`${restaurantName}: ${label} must be a valid number.`);
    }
}

function buildGeoUpdate(restaurant) {
    validateCoordinate(restaurant.lat, "lat", restaurant.name);
    validateCoordinate(restaurant.lng, "lng", restaurant.name);

    return {
        "location.geo": {
            type: "Point",
            coordinates: [restaurant.lng, restaurant.lat]
        },
        "location.distanceFromCampus": restaurant.distanceFromCampus
    };
}

async function updateRestaurantGeo() {
    const connected = await connectDB();

    if (!connected) {
        throw new Error("MongoDB connection failed.");
    }

    let matched = 0;
    let modified = 0;
    const missing = [];

    for (const restaurant of RESTAURANT_GEO_UPDATES) {
        const updatePayload = buildGeoUpdate(restaurant);

        if (isDryRun) {
            console.log(`[dry-run] ${restaurant.name}`, updatePayload);
            continue;
        }

        const result = await Restaurant.updateOne(
            { _id: restaurant.id },
            { $set: updatePayload },
            { runValidators: true }
        );

        matched += result.matchedCount;
        modified += result.modifiedCount;

        if (result.matchedCount === 0) {
            missing.push({
                id: restaurant.id,
                name: restaurant.name
            });
        }

        console.log(
            `${restaurant.name}: matched=${result.matchedCount}, modified=${result.modifiedCount}`
        );
    }

    console.log("\nRestaurant geo update finished.");
    console.log({
        totalInput: RESTAURANT_GEO_UPDATES.length,
        matched,
        modified,
        missingCount: missing.length,
        missing
    });
}

updateRestaurantGeo()
    .catch((error) => {
        console.error("Failed to update restaurant geo:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
