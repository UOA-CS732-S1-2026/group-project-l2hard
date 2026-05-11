import mongoose from "mongoose";

const { Schema, model } = mongoose;

const userProfileSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        preferredCuisine: [
            {
                type: String,
                trim: true
            }
        ],
        defaultBudget: {
            type: Number,
            default: 20,
            min: 0
        },
        defaultMinBudget: {
            type: Number,
            default: 5,
            min: 0
        },
        defaultMaxBudget: {
            type: Number,
            default: 20,
            min: 0
        },
        defaultDistance: {
            type: Number,
            default: 10,
            min: 0
        },
        favoriteFoodCategories: [
            {
                type: String,
                trim: true
            }
        ],
        dislikedItems: [
            {
                type: String,
                trim: true
            }
        ],
        preferredDrinks: [
            {
                type: String,
                trim: true
            }
        ],
        preferredModifiers: [
            {
                type: String,
                trim: true
            }
        ],
        agentMemory: {
            type: Schema.Types.Mixed,
            default: {}
        },
        rankingSignals: {
            type: Schema.Types.Mixed,
            default: {}
        },
        resetToDefault: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);


userProfileSchema.index({ preferredCuisine: 1 });

const UserProfile = model("UserProfile", userProfileSchema);

export default UserProfile;
