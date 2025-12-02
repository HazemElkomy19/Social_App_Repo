import { Router } from "express";
import CommentService from "./Services/comments.service";
import { authentication } from "../../Middlewares/authentication.middleware";


const commentsController = Router();

// Add a comment or reply
commentsController.post("/", authentication, CommentService.addComment);

// Get comment by ID
commentsController.get("/:id", CommentService.getCommentById);

// Get comment with all replies
commentsController.get("/:id/replies", CommentService.getCommentWithReplies);

// Update comment
commentsController.patch("/:id", authentication, CommentService.updateComment);

// Freeze/Unfreeze comment
commentsController.patch("/:id/freeze", authentication, CommentService.freezeComment);

// Soft delete comment
commentsController.delete("/:id/soft", authentication, CommentService.deleteCommentSoft);

// Hard delete comment (with cascade)
commentsController.delete("/:id/hard", authentication, CommentService.deleteCommentHard);


export  {commentsController};
