import mongoose from "mongoose";
import { IConversation } from "../../Common";


const conversationsSchema = new mongoose.Schema<IConversation>({
    type:{
        type:String,
        enum:["direct","group"],
        default:"direct"
    },
    name:{
        type:String,
    },
    members:[{
        ref:"User",
        type:mongoose.Schema.Types.ObjectId,
        required:true
    }]
    
    
    
});

const ConversationsModel = mongoose.model<IConversation>("Conversations",conversationsSchema);
export {ConversationsModel};
