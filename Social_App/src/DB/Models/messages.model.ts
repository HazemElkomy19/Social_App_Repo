import mongoose from "mongoose";
import { IMessage } from "../../Common";


const messagesSchema = new mongoose.Schema<IMessage>({
    senderId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    conversationId:{type:mongoose.Schema.Types.ObjectId,ref:"Conversations",required:true},
    text:String,
    attachments:[String],
    
});

const MessagesModel = mongoose.model<IMessage>("Messages",messagesSchema);
export {MessagesModel};
