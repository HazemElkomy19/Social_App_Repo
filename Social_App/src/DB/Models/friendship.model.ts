

import mongoose from "mongoose";
import { FriendshipStatus } from "../../Common";
import { IFriendship } from "../../Common/interfaces/user.interface";
const friendshipSchema = new mongoose.Schema<IFriendship>({
    requestFromId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    requestToId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    status:{type:String,enum:FriendshipStatus,default:FriendshipStatus.PENDING},
})

const FriendshipModel = mongoose.model<IFriendship>("Friendship",friendshipSchema);
export {FriendshipModel};
