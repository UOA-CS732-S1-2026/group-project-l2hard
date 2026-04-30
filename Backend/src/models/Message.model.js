import mongoose from "mongoose";

const { Schema, model } = mongoose;

const messageSchema = new Schema(
    {
        conversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },
        senderType: {
            type: String,
            enum: ["user", "assistant"],
            required: true
        },
        text: {
            type: String,
            required: true,
            trim: true
        },
        role: {
            type: String,
            enum: ["user", "assistant", "system"],
            default: undefined
        },
        content: {
            type: String,
            trim: true,
            default: ""
        },
        structuredContent: {
            type: Schema.Types.Mixed,
            default: null
        },
        agentMeta: {
            type: Schema.Types.Mixed,
            default: null
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ text: "text" });
messageSchema.index({ "agentMeta.actionType": 1 });

const Message = model("Message", messageSchema);

export default Message;
