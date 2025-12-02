import mongoose from "mongoose";
import { ILike } from "../../Common";

const likeSchema = new mongoose.Schema<ILike>(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        refId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            refPath: "onModel"
        },
        onModel: {
            type: String,
            required: true,
            enum: ["Post", "Comment"]
        }
    },
    { timestamps: true }
);

// Compound index to ensure one like per user per item
likeSchema.index({ userId: 1, refId: 1, onModel: 1 }, { unique: true });

const LikeModel = mongoose.model<ILike>("Like", likeSchema);

export { LikeModel };
