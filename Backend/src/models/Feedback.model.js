import mongoose from "mongoose";

const { Schema, model } = mongoose;

const feedbackSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        type: {
            type: String,
            enum: ["recommendation", "preferences", "idea", "bug", "general"],
            default: "general"
        },
        rating: {
            type: Number,
            min: 1,
            max: 5,
            default: 4
        },
        message: {
            type: String,
            trim: true,
            required: true,
            maxlength: 3000
        },
        relatedConversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            default: null
        },
        relatedMenuId: {
            type: Schema.Types.ObjectId,
            ref: "Menu",
            default: null
        },
        page: {
            type: String,
            trim: true,
            default: "feedback"
        },
        status: {
            type: String,
            enum: ["new", "reviewed", "resolved", "ignored"],
            default: "new"
        },
        adminNote: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

feedbackSchema.index({ status: 1, createdAt: -1 });
feedbackSchema.index({ userId: 1, createdAt: -1 });

const Feedback = model("Feedback", feedbackSchema);

export default Feedback;
