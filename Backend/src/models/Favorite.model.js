import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const favoriteSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    menuId: {
      type: Schema.Types.ObjectId,
      ref: "Menu",
      required: true,
    },
    snapshot: {
      menuName: {
        type: String,
        default: "",
      },
      category: {
        type: String,
        default: "",
      },
      majorCategory: {
        type: String,
        default: "",
      },
      majorCategoryLabel: {
        type: String,
        default: "",
      },
      price: {
        type: Number,
        default: null,
      },
      rating: {
        type: Number,
        default: null,
      },
      isAvailable: {
        type: Boolean,
        default: true,
      },
      imageUrl: {
        type: String,
        default: "",
      },
      imageGroupKey: {
        type: String,
        default: "",
      },
      restaurantId: {
        type: Schema.Types.ObjectId,
        ref: "Restaurant",
        default: null,
      },
      restaurantName: {
        type: String,
        default: "",
      },
      priceRange: {
        type: String,
        default: "",
      },
      distanceFromCampus: {
        type: Schema.Types.Mixed,
        default: null,
      },
    },
    savedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "favorite_items_v2",
  }
);

favoriteSchema.index({ userId: 1, menuId: 1 }, { unique: true });
favoriteSchema.index({ userId: 1, savedAt: -1 });

const Favorite = models.Favorite || model("Favorite", favoriteSchema);

export default Favorite;