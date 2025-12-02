import { NextFunction, Request, Response } from "express";
import { IRequest } from "../../../Common";
import { IPost } from "../../../Common";
import { BadRequestException } from "../../../utils";
import { Types } from "mongoose";

import { FriendshipRepository } from "../../../DB/Repositories/freindship.repository";
import { UserRepository } from "../../../DB/Repositories/user.repository";
import { FriendshipStatus } from "../../../Common/enums/user.enum";
import { s3ClientService } from "../../../utils";
import { PostRepository } from "../../../DB/Repositories/post.repository";
import { successResponse ,pagination } from "../../../utils";
import { localEmitter } from "../../../utils/Services/sendEmail.utils";
import { UserModel } from "../../../DB/Models";


class PostService {

    private friendshipRepo = new FriendshipRepository();
    private userRepo = new UserRepository(UserModel);
    private s3ClientService = new s3ClientService();
    private postRepo = new PostRepository();   
    addPost = async (req:Request,res:Response,next:NextFunction)=>{
        const {user:{_id, firstName, lastName}} = (req as unknown as IRequest).loggedInUser;
        const {description,tags,allowComments} = req.body;
        const files = req.files as Express.Multer.File[];
        if (!description && !files.length){
            throw next(new BadRequestException("Description or files are required"));
        }
        let uniqueTags:Types.ObjectId[] = []
        let taggedUsers:any[] = [];
        //here instead of using user use populate in frindships
        if (tags){
            uniqueTags = Array.from(new Set(tags));
            const friendships = await this.friendshipRepo.findDocuments({
                $or:
                    [{requestFromId:_id,requestToId: {$in:uniqueTags}},
                    {requestFromId: {$in:uniqueTags},requestToId:_id}],
                    status:FriendshipStatus.ACCEPTED
                },
                undefined,
                {populate:[{path:"requestFromId"},{path:"requestToId"}]}
            );
            if(friendships.length !== uniqueTags.length){
                throw next(new BadRequestException("Invalid tags"));
            }
            
            // Get tagged users for email notification
            taggedUsers = await this.userRepo.findDocuments({_id: {$in: uniqueTags}});
        }
        
        let attachments:string[] = [];
        if (files?.length){
            const uploadedData= await this.s3ClientService.uploadFilesOnS3(files, `${_id}/posts`);
            attachments = uploadedData.map(({key})=>key);
        }
        const post = await this.postRepo.createNewDocument({
            description,
            tags:uniqueTags,
            allowComments,
            attachments,
            ownerId:_id
        });
        
        // Send email notifications to tagged users  
        if (taggedUsers.length > 0) {
            taggedUsers.forEach(user => {
                localEmitter.emit('sendEmail', {
                    to: user.email as string,
                    subject: `You were tagged in a post by ${firstName} ${lastName}`,
                    content: `
                        <h2>You've been tagged!</h2>
                        <p>${firstName} ${lastName} tagged you in a post.</p>
                        <p><strong>Post:</strong> ${description || 'Check out the shared media!'}</p>
                        <p>Log in to see the full post.</p>
                    `
                });
            });
        }
        
        return res.json(successResponse("Post added successfully",201,post));
    }
    listHomePosts = async (req:Request,res:Response,next:NextFunction)=>{
        const {page,limit} = req.query;
        
        // Use mongoose-paginate-v2 with proper options
        const posts = await this.postRepo.paginateDocuments(
            {isDeleted: false},
            {
                limit: Number(limit) || 10,
                page: Number(page) || 1
            }
        );
        return res.json(successResponse("Posts fetched successfully",200,posts));
    }
    
    getPostById = async (req:Request,res:Response,next:NextFunction)=>{
        const {id} = req.params;
        if (!Types.ObjectId.isValid(id)){
            throw next(new BadRequestException("Invalid post ID"));
        }
        
        const post = await this.postRepo.findDocumentById(new Types.ObjectId(id));
        if (!post){
            throw next(new BadRequestException("Post not found"));
        }
        
        return res.json(successResponse("Post fetched successfully",200,post));
    }
    
    freezePost = async (req:Request,res:Response,next:NextFunction)=>{
        const {id} = req.params;
        const {freeze} = req.body; // true to freeze, false to unfreeze
        
        if (!Types.ObjectId.isValid(id)){
            throw next(new BadRequestException("Invalid post ID"));
        }
        
        const post = await this.postRepo.updateOneDocument(
            {_id: new Types.ObjectId(id)},
            {isFrozen: freeze},
            {new: true}
        );
        
        if (!post){
            throw next(new BadRequestException("Post not found"));
        }
        
        return res.json(successResponse(
            freeze ? "Post frozen successfully" : "Post unfrozen successfully",
            200,
            post
        ));
    }
    
    deletePostSoft = async (req:Request,res:Response,next:NextFunction)=>{
        const {id} = req.params;
        
        if (!Types.ObjectId.isValid(id)){
            throw next(new BadRequestException("Invalid post ID"));
        }
        
        const post = await this.postRepo.updateOneDocument(
            {_id: new Types.ObjectId(id)},
            {isDeleted: true},
            {new: true}
        );
        
        if (!post){
            throw next(new BadRequestException("Post not found"));
        }
        
        return res.json(successResponse("Post deleted successfully (soft delete)",200,post));
    }
    
    deletePostHard = async (req:Request,res:Response,next:NextFunction)=>{
        const {id} = req.params;
        
        if (!Types.ObjectId.isValid(id)){
            throw next(new BadRequestException("Invalid post ID"));
        }
        
        // Hard delete will trigger cascade delete for comments
        const post = await this.postRepo.deleteByIdDocument(id as unknown as Types.ObjectId);
        
        if (!post){
            throw next(new BadRequestException("Post not found"));
        }
        
        return res.json(successResponse("Post deleted successfully (hard delete)",200,post));
    }
    
    updatePost = async (req:Request,res:Response,next:NextFunction)=>{
        const {id} = req.params;
        const {description, allowComments} = req.body;
        
        if (!Types.ObjectId.isValid(id)){
            throw next(new BadRequestException("Invalid post ID"));
        }
        
        const updateData: any = {};
        if (description !== undefined) updateData.description = description;
        if (allowComments !== undefined) updateData.allowComments = allowComments;
        
        const post = await this.postRepo.updateOneDocument(
            {_id: new Types.ObjectId(id)},
            updateData,
            {new: true}
        );
        
        if (!post){
            throw next(new BadRequestException("Post not found"));
        }
        
        return res.json(successResponse("Post updated successfully",200,post));
    }
    
}

export default new PostService();

