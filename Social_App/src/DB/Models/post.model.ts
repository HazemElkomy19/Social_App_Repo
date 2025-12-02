import mongoose , {PaginateModel} from "mongoose";
import { IPost } from "../../Common";
import mongoosePaginate from "mongoose-paginate-v2";


const postSchema = new mongoose.Schema<IPost>({
    description:String,
    attachments:[String],
    ownerId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    allowComments:{type:Boolean,default:true},
    tags:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"User"
        }
    ],
    isFrozen:{type:Boolean,default:false},
    isDeleted:{type:Boolean,default:false}
    
}, {timestamps: true});

postSchema.plugin(mongoosePaginate);

// Cascade delete comments when post is hard deleted
postSchema.pre('findOneAndDelete', async function(next) {
    const docToDelete = await this.model.findOne(this.getFilter());
    if (docToDelete) {
        // Import CommentModel to delete associated comments
        const { CommentModel } = await import('./comment.model');
        await CommentModel.deleteMany({ refId: docToDelete._id, onModel: 'Post' });
    }
    next();
});

postSchema.pre('deleteMany', async function(next) {
    const docsToDelete = await this.model.find(this.getFilter());
    if (docsToDelete.length > 0) {
        const { CommentModel } = await import('./comment.model');
        const postIds = docsToDelete.map(doc => doc._id);
        await CommentModel.deleteMany({ refId: { $in: postIds }, onModel: 'Post' });
    }
    next();
});

export const PostModel = mongoose.model<IPost , PaginateModel<IPost>>("Post",postSchema);


