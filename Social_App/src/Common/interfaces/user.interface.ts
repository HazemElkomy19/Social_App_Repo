import { OTPType, UserGender, UserProvider, UserRoles } from "..";
import mongoose, { Document,Types } from "mongoose";
import { JwtPayload } from "jsonwebtoken";
import { Request } from "express";
import { FriendshipStatus } from "../enums/user.enum";
interface IOTP{
    value:string;
    expiresAt:number;
    type:OTPType;
}
interface IUser extends Document<Types.ObjectId>{
    firstName: string;
    lastName: string;
    email: string;
    isVerified?: boolean;
    password: string;
    role: UserRoles;
    gender: UserGender;
    DOB?: Date;
    profilePicture?: string;
    coverPicture?: string;
    provider: UserProvider;
    phoneNumber?: string;
    googleId?: string;
    isBlocked?: boolean;
    twoFactorEnabled?: boolean;
    newEmail?: string;
    OTPs?:IOTP[];
}
interface IEmailArgs{
    to:string;
    cc?:string;
    subject:string;
    content:string;
    attachments?:[];
}
interface IBlackListedToken extends Document{
    tokenId:string;
    expiresAt:Date;
}
interface IRequest extends Request{
    loggedInUser:{user:IUser , token:JwtPayload};
}
interface IFriendship extends Document<Types.ObjectId>{
    requestFromId:Types.ObjectId;
    requestToId:Types.ObjectId;
    status:FriendshipStatus;
}
interface IConversation extends Document<Types.ObjectId>{
    type:String;
    name?:String;
    members:Types.ObjectId[];
}
interface IMessage extends Document<Types.ObjectId>{
    senderId:Types.ObjectId;
    conversationId:Types.ObjectId;
    text:String;
    attachments:String[];
}

interface IPost extends Document<Types.ObjectId>{
    description:String;
    attachments:String[];
    ownerId:Types.ObjectId;
    allowComments:Boolean;
    tags:Types.ObjectId[];
    isFrozen?:Boolean;
    isDeleted?:Boolean;
}
interface IComment extends Document<Types.ObjectId>{
    content:String;
    attachments:String;
    userId:Types.ObjectId;
    refId:Types.ObjectId;
    onModel:String;
    isFrozen?:Boolean;
    isDeleted?:Boolean;
}
interface ILike extends Document<Types.ObjectId>{
    userId:Types.ObjectId;
    refId:Types.ObjectId;
    onModel:String;
}
export {IUser,IEmailArgs,IBlackListedToken,IRequest,IFriendship,IConversation,IMessage,IPost,IComment,ILike};