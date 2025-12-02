// src/Modules/Services/profile.service.ts
import { s3ClientService, BadRequestException, successResponse, failedResponse } from "../../../utils";
import { NextFunction, Request, Response } from "express";
import { FriendshipStatus, IFriendship, IRequest } from "../../../Common";
import { IUser } from "../../../Common";
import { UserRepository } from "../../../DB/Repositories";
import { UserModel ,ConversationsModel } from "../../../DB/Models";
import mongoose, { FilterQuery, Types } from "mongoose";
import {ConversationRepository} from "../../../DB/Repositories";
import {FriendshipRepository} from "../../../DB/Repositories/freindship.repository";

export class ProfileService {
    private s3ClientService = new s3ClientService();
    private userRepo = new UserRepository(UserModel);
    private friendshipRepo = new FriendshipRepository();
    private conversationRepo = new ConversationRepository(ConversationsModel);
    uploadProfilePicture = async (req: Request, res: Response) => {
        try {
            const { file } = req;
            const { user } = (req as unknown as IRequest).loggedInUser;

            if (!file) {
                throw new BadRequestException("No file uploaded");
            }

            const {key,url} = await this.s3ClientService.uploadfileOnS3(file, `${user._id}/profile`);
            user.profilePicture = key;
            await user.save();
            return res.json(successResponse("File uploaded successfully", 200, {key,url}));

        } catch (error: any) { // Use 'any' to access error properties
            
            console.error("❌ FILE UPLOAD FAILED:", error); 

           
            return res.status(500).json(failedResponse("File upload failed", 500, {
                message: error.message,
                code: error.code, 
                stack: error.stack 
            }));
        }
    }

    updateProfile = async (req:Request , res:Response)=>{
        const {firstName , lastName ,email, phoneNumber , gender , DOB , password}:IUser = req.body;
        // const user = await this.userRepo.findDocumentById(req.params._id  as unknown as mongoose.Types.ObjectId);
        // if(!user){
        //     throw new BadRequestException("User not found");
        // }
        // if (firstName) user.firstName = firstName;
        // if (lastName) user.lastName = lastName;
        // if (phoneNumber) user.phoneNumber = phoneNumber;
        // if (gender) user.gender = gender;
        // if (DOB) user.DOB = DOB;
        // if (password) user.password = password;
        
        // await user.save();
        const user = await this.userRepo.updateOneDocument({ _id: req.params._id ,email}, {$set:{firstName,lastName,phoneNumber,gender,DOB,password}} ,{new:true});
        return res.json(successResponse("User updated successfully", 200, user));
        
    }

    listUsers = async (req: Request, res: Response) => {
        const users = await this.userRepo.findDocuments();
        return res.json(successResponse<IUser[]>("Users retrieved successfully", 200, users));
    }

    renewProfilePicture = async (req: Request, res: Response) => {
     
            const { user } = (req as unknown as IRequest).loggedInUser;
            const {key,keyType} :{key:string,keyType:"profilePicture" | "coverPicture"} = req.body;
           
            if(user[keyType] as string !== key){
                throw new BadRequestException("Invalid key");
            }
            const url = await this.s3ClientService.getfileWithSignedUrl(key);
            return res.json(successResponse("Signed url renewed successfully", 200, {key,url}));
         
        
    }

    deleteAccount = async (req: Request, res: Response) => {
        const { user } = (req as unknown as IRequest).loggedInUser;
        const deletedUser = await this.userRepo.deleteByIdDocument(user._id as unknown as mongoose.Schema.Types.ObjectId);
        if(!deletedUser){
            throw new BadRequestException("User not found");
        }
    //    const deltedResult = await this.s3ClientService.deleteFileFromS3(deletedUser?.profilePicture as string);
        return res.json(successResponse<unknown>("Account deleted successfully", 200,{deletedUser}));
    }

    getProfileData = async (req: Request, res: Response) => {
        const user = await this.userRepo.findDocumentById(req.params._id  as unknown as mongoose.Types.ObjectId);
        if(!user){
            throw new BadRequestException("User not found");
        }
        return res.json(successResponse<IUser>("Profile data retrieved successfully", 200, user));
    }

    //sendFreindShip request

    sendFriendShipRequest = async (req: Request, res: Response) => {
        const { user:{_id} } = (req as unknown as IRequest).loggedInUser;
        if(!_id){
            throw new BadRequestException("User not found");
        }
        const { requestToId } = req.body;
        const requestToUser = await this.userRepo.findDocumentById(requestToId as unknown as mongoose.Types.ObjectId);
        if(!requestToUser){
            throw new BadRequestException("Receiver User not found");
        }
        

         await this.friendshipRepo.createNewDocument({requestFromId:_id,requestToId});
        return res.json(successResponse("Friendship request sent successfully", 200));
    }


    //listFriendship Requests

    listFriendshipRequests = async (req: Request, res: Response) => {
        const { user:{_id} } = (req as unknown as IRequest).loggedInUser;
        const {status} = req.query;
        const filters:FilterQuery<IFriendship> = {status : status ? status : FriendshipStatus.PENDING};
        if (filters.status === FriendshipStatus.ACCEPTED){
            filters.$or = [{requestFromId:_id},{requestToId:_id}];
        }
        else{
            filters.requestToId = _id;
        }
        const requests = await this.friendshipRepo.findDocuments(filters , undefined , {populate:[
            {path:"requestFromId" , select:"firstName lastName profilePicture"},
            {path:"requestToId" , select:"firstName lastName profilePicture"}
        ]});

        const groups = await this.conversationRepo.findDocuments({type:"group" , members:{$in:[_id]}});
        return res.json(successResponse("Friendship requests retrieved successfully", 200, {requests,groups}));
    }

    



    //acceptFriendshipRequest
    respondToFriendshipRequest = async (req: Request, res: Response) => {
        const { user:{_id} } = (req as unknown as IRequest).loggedInUser;
        const {freindshipRequestId , response} = req.body;
        const fremshipRequest = await this.friendshipRepo.findOneDocument({_id:freindshipRequestId,requestToId:_id,status:FriendshipStatus.PENDING});
        if(!fremshipRequest){
            throw new BadRequestException("Friendship request not found");
        }
        fremshipRequest.status = response;
        await fremshipRequest.save();
        return res.json(successResponse("Friendship request responded successfully", 200,fremshipRequest));
    }

    createGroup = async (req: Request, res: Response) => {
        const { user:{_id} } = (req as unknown as IRequest).loggedInUser;
        const { name , memberIds} = req.body;
        const members = await this.userRepo.findDocuments({_id:{$in:memberIds}});
        if(!members){
            throw new BadRequestException("Members not found");
        }
        const freindship = await this.friendshipRepo.findDocuments(
            {$or:
                [{requestFromId:_id,requestToId: {$in:memberIds}},
                {requestFromId: {$in:memberIds},requestToId:_id}],
                status:FriendshipStatus.ACCEPTED
            }
        );
        if(!freindship){
            throw new BadRequestException("Members are not friends");
        }
        const group = await this.conversationRepo.createNewDocument({type:"group",name,members:[_id,...memberIds]});
        return res.json(successResponse("Group created successfully", 200,group));
    }

    blockUser = async (req: Request, res: Response) => {
        const { id } = req.params;
        
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException("Invalid user ID");
        }
        
        const user = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(id) },
            { isBlocked: true },
            { new: true }
        );
        
        if (!user) {
            throw new BadRequestException("User not found");
        }
        
        return res.json(successResponse("User blocked successfully", 200, user));
    }
    
    unblockUser = async (req: Request, res: Response) => {
        const { id } = req.params;
        
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException("Invalid user ID");
        }
        
        const user = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(id) },
            { isBlocked: false },
            { new: true }
        );
        
        if (!user) {
            throw new BadRequestException("User not found");
        }
        
        return res.json(successResponse("User unblocked successfully", 200, user));
    }
    
    unfriend = async (req: Request, res: Response) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { friendId } = req.body;
        
        if (!Types.ObjectId.isValid(friendId)) {
            throw new BadRequestException("Invalid friend ID");
        }
        
        const friendship = await this.friendshipRepo.findOneDocument({
            $or: [
                { requestFromId: _id, requestToId: friendId },
                { requestFromId: friendId, requestToId: _id }
            ],
            status: FriendshipStatus.ACCEPTED
        });
        
        if (!friendship) {
            throw new BadRequestException("Friendship not found");
        }
        
        await this.friendshipRepo.deleteByIdDocument(friendship._id as unknown as mongoose.Schema.Types.ObjectId);
        
        return res.json(successResponse("Friend removed successfully", 200));
    }
    
    deleteFriendRequest = async (req: Request, res: Response) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { requestId } = req.params;
        
        if (!Types.ObjectId.isValid(requestId)) {
            throw new BadRequestException("Invalid request ID");
        }
        
        const friendRequest = await this.friendshipRepo.findOneDocument({
            _id: new Types.ObjectId(requestId),
            $or: [
                { requestFromId: _id },
                { requestToId: _id }
            ]
        });
        
        if (!friendRequest) {
            throw new BadRequestException("Friend request not found");
        }
        
        await this.friendshipRepo.deleteByIdDocument(friendRequest._id as unknown as mongoose.Schema.Types.ObjectId);
        
        return res.json(successResponse("Friend request deleted successfully", 200));
    }

}

export default new ProfileService();
