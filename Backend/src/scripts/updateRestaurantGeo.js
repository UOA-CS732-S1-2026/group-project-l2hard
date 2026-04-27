import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.model.js";
import { RESTAURANT_GEO_UPDATES } from "../data/restaurantGeoUpdates.js";

/**
 * Backfills Restaurant documents with geo fields used by Homepage and Chat distance logic.
 *
 * Run:
 *   cd Backend
 *   npm run restaurants:geo
 *
 * Dry run:
 *   cd Backend
 *   npm run restaurants:geo -- --dry-run
 *
 * Why this script is defensive:
 * - Some imports may keep the original JSON _id.
 * - Some imports may generate new MongoDB _id values.
 * - Therefore we match by original _id first, then fall back to exact restaurant name.
 */

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");

function validateCoordinate(value, label, restaurantName) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`${restaurantName}: ${label} must be a valid number.`);
  }
}

function buildRestaurantFilter(restaurant) {
  const filters = [];

  if (restaurant.id && mongoose.Types.ObjectId.isValid(restaurant.id)) {
    filters.push({ _id: restaurant.id });
  }

  if (restaurant.name) {
    filters.push({ name: restaurant.name });
  }

  if (restaurant.googleMapsUrl) {
    filters.push({ "location.googleMapsUrl": restaurant.googleMapsUrl });
  }

  if (!filters.length) {
    throw new Error(`${restaurant.name || restaurant.id}: cannot build update filter.`);
  }

  return filters.length === 1 ? filters[0] : { $or: filters };
}

function buildGeoUpdate(restaurant) {
  validateCoordinate(restaurant.lat, "lat", restaurant.name);
  validateCoordinate(restaurant.lng, "lng", restaurant.name);

  return {
    "location.geo": {
      type: "Point",
      coordinates: [restaurant.lng, restaurant.lat],
    },
    "location.distanceFromCampus": restaurant.distanceFromCampus,
    "location.googleMapsUrl": restaurant.googleMapsUrl,
  };
}

async function updateRestaurantGeo() {
  const connected = await connectDB();

  if (!connected) {
    throw new Error("MongoDB connection failed. Check MONGODB_URI in Backend/.env.");
  }

  let matched = 0;
  let modified = 0;
  const missing = [];

  for (const restaurant of RESTAURANT_GEO_UPDATES) {
    const filter = buildRestaurantFilter(restaurant);
    const updatePayload = buildGeoUpdate(restaurant);

    if (isDryRun) {
      const existing = await Restaurant.findOne(filter).select("name location.geo location.distanceFromCampus location.googleMapsUrl").lean();
      console.log(`[dry-run] ${restaurant.name}`, {
        filter,
        found: Boolean(existing),
        current: existing,
        updatePayload,
      });
      continue;
    }

    const result = await Restaurant.updateOne(
      filter,
      { $set: updatePayload },
      { runValidators: true }
    );

    matched += result.matchedCount;
    modified += result.modifiedCount;

    if (result.matchedCount === 0) {
      missing.push({
        id: restaurant.id,
        name: restaurant.name,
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
    missing,
  });

  if (missing.length) {
    console.warn("\nSome restaurants were not matched. Check if their names changed in MongoDB.");
  }
}

updateRestaurantGeo()
  .catch((error) => {
    console.error("Failed to update restaurant geo:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
