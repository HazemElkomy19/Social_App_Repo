import mongoose from "mongoose";
import { IComment } from "../../Common";

const commentSchema = new mongoose.Schema<IComment>({
    content:String,
    attachments:String,
    userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    refId:{type:mongoose.Schema.Types.ObjectId,refPath:"onModel",required:true},
    onModel:{type:String,enum:["Post","Comment"],required:true},
    isFrozen:{type:Boolean,default:false},
    isDeleted:{type:Boolean,default:false}
}, {timestamps: true});


// Cascade delete replies when comment is hard deleted
commentSchema.pre('findOneAndDelete', async function(next) {
    const docToDelete = await this.model.findOne(this.getFilter());
    if (docToDelete) {
        // Recursively delete all replies to this comment
        await this.model.deleteMany({ refId: docToDelete._id, onModel: 'Comment' });
    }
    next();
});

commentSchema.pre('deleteMany', async function(next) {
    const docsToDelete = await this.model.find(this.getFilter());
    if (docsToDelete.length > 0) {
        const commentIds = docsToDelete.map(doc => doc._id);
        // Recursively delete all replies to these comments
        await this.model.deleteMany({ refId: { $in: commentIds }, onModel: 'Comment' });
    }
    next();
});

const CommentModel = mongoose.model<IComment>("Comment",commentSchema);
export {CommentModel};

