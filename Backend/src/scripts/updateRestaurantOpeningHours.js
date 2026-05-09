import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.model.js";
import { RESTAURANT_OPENING_HOUR_UPDATES } from "../data/restaurantOpeningHourUpdates.js";

/**
 * Backfills Restaurant documents with researched opening hours.
 *
 * Run:
 *   cd Backend
 *   npm run restaurants:hours
 *
 * Dry run:
 *   cd Backend
 *   npm run restaurants:hours -- --dry-run
 *
 * The script matches by original JSON _id first, then exact name. It only updates
 * `openingHours`; no menu data, geo data, or ratings are changed.
 */

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");

const VALID_DAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
const TIME_PATTERN = /^$|^([01]\d|2[0-3]):[0-5]\d$/;

function validateOpeningHours(restaurant) {
  if (!Array.isArray(restaurant.openingHours)) {
    throw new Error(`${restaurant.name}: openingHours must be an array.`);
  }

  const seen = new Set();

  for (const item of restaurant.openingHours) {
    if (!VALID_DAYS.has(item.day)) {
      throw new Error(`${restaurant.name}: invalid day '${item.day}'.`);
    }

    if (seen.has(item.day)) {
      throw new Error(`${restaurant.name}: duplicate day '${item.day}'.`);
    }

    seen.add(item.day);

    if (!TIME_PATTERN.test(item.open) || !TIME_PATTERN.test(item.close)) {
      throw new Error(
        `${restaurant.name}: invalid time for ${item.day}. Use HH:mm or empty string for closed days.`
      );
    }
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

  if (!filters.length) {
    throw new Error(`${restaurant.name || restaurant.id}: cannot build update filter.`);
  }

  return filters.length === 1 ? filters[0] : { $or: filters };
}

async function updateRestaurantOpeningHours() {
  const connected = await connectDB();

  if (!connected) {
    throw new Error("MongoDB connection failed. Check MONGODB_URI in Backend/.env.");
  }

  let matched = 0;
  let modified = 0;
  const missing = [];

  for (const restaurant of RESTAURANT_OPENING_HOUR_UPDATES) {
    validateOpeningHours(restaurant);

    const filter = buildRestaurantFilter(restaurant);
    const updatePayload = { openingHours: restaurant.openingHours };

    if (isDryRun) {
      const existing = await Restaurant.findOne(filter).select("name openingHours").lean();
      console.log(`[dry-run] ${restaurant.name}`, {
        filter,
        found: Boolean(existing),
        current: existing?.openingHours ?? null,
        updatePayload,
        source: restaurant.source,
        confidence: restaurant.confidence,
        notes: restaurant.notes,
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
      missing.push({ id: restaurant.id, name: restaurant.name });
    }

    console.log(
      `${restaurant.name}: matched=${result.matchedCount}, modified=${result.modifiedCount}, confidence=${restaurant.confidence}`
    );
  }

  console.log("\nRestaurant opening-hour update finished.");
  console.log({
    totalInput: RESTAURANT_OPENING_HOUR_UPDATES.length,
    matched,
    modified,
    missingCount: missing.length,
    missing,
  });

  if (missing.length) {
    console.warn("\nSome restaurants were not matched. Check if their names changed in MongoDB.");
  }
}

updateRestaurantOpeningHours()
  .catch((error) => {
    console.error("Failed to update restaurant opening hours:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
