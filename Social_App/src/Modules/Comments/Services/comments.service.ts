import { NextFunction, Request, Response } from "express";
import { IRequest } from "../../../Common";
import { BadRequestException } from "../../../utils";
import { Types } from "mongoose";
import { CommentRepository } from "../../../DB/Repositories/comment.repository";
import { successResponse } from "../../../utils";
import { CommentModel } from "../../../DB/Models";

class CommentService {
    private commentRepo = new CommentRepository(CommentModel);

    addComment = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { content, attachments, refId, onModel } = req.body;

        if (!content) {
            throw next(new BadRequestException("Content is required"));
        }

        if (!refId || !onModel) {
            throw next(new BadRequestException("refId and onModel are required"));
        }

        if (!["Post", "Comment"].includes(onModel)) {
            throw next(new BadRequestException("onModel must be either 'Post' or 'Comment'"));
        }

        const comment = await this.commentRepo.createNewDocument({
            content,
            attachments,
            userId: _id,
            refId: new Types.ObjectId(refId),
            onModel
        });

        return res.json(successResponse("Comment added successfully", 201, comment));
    }

    getCommentById = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        const comment = await this.commentRepo.findDocumentById(new Types.ObjectId(id));

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        return res.json(successResponse("Comment fetched successfully", 200, comment));
    }

    getCommentWithReplies = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        const comment = await this.commentRepo.findDocumentById(new Types.ObjectId(id));

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        // Get all replies to this comment
        const replies = await this.commentRepo.findDocuments({
            refId: comment._id,
            onModel: "Comment",
            isDeleted: false
        });

        return res.json(successResponse("Comment with replies fetched successfully", 200, {
            comment,
            replies
        }));
    }

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;
        const { content, attachments } = req.body;

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        const updateData: any = {};
        if (content !== undefined) updateData.content = content;
        if (attachments !== undefined) updateData.attachments = attachments;

        const comment = await this.commentRepo.updateOneDocument(
            { _id: new Types.ObjectId(id) },
            updateData,
            { new: true }
        );

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        return res.json(successResponse("Comment updated successfully", 200, comment));
    }

    freezeComment = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;
        const { freeze } = req.body; // true to freeze, false to unfreeze

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        const comment = await this.commentRepo.updateOneDocument(
            { _id: new Types.ObjectId(id) },
            { isFrozen: freeze },
            { new: true }
        );

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        return res.json(successResponse(
            freeze ? "Comment frozen successfully" : "Comment unfrozen successfully",
            200,
            comment
        ));
    }

    deleteCommentSoft = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        const comment = await this.commentRepo.updateOneDocument(
            { _id: new Types.ObjectId(id) },
            { isDeleted: true },
            { new: true }
        );

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        return res.json(successResponse("Comment deleted successfully (soft delete)", 200, comment));
    }

    deleteCommentHard = async (req: Request, res: Response, next: NextFunction) => {
        const { id } = req.params;

        if (!Types.ObjectId.isValid(id)) {
            throw next(new BadRequestException("Invalid comment ID"));
        }

        // Hard delete will trigger cascade delete for replies
        const comment = await this.commentRepo.deleteByIdDocument(new Types.ObjectId(id));

        if (!comment) {
            throw next(new BadRequestException("Comment not found"));
        }

        return res.json(successResponse("Comment deleted successfully (hard delete)", 200, comment));
    }
}

export default new CommentService();
