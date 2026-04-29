import mongoose from "mongoose";

const { Schema, model } = mongoose;

const conversationSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        preferenceType: {
            type: String,
            trim: true,
            default: ""
        },
        sessionKey: {
            type: String,
            trim: true,
            default: ""
        },
        summary: {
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

conversationSchema.index({ userId: 1, createdAt: -1 });
conversationSchema.index({ userId: 1, sessionKey: 1 });

const Conversation = model("Conversation", conversationSchema);

export default Conversation;
