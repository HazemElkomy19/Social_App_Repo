import { Router } from "express";

import { Multer } from "../../Middlewares";
import PostService from "./Services/posts.service";
import { authentication } from "../../Middlewares/authentication.middleware";


const postsController = Router();

// Create post
postsController.post("/add-post", authentication, Multer().array("files",3), PostService.addPost);

// List posts
postsController.get("/list-home-posts", PostService.listHomePosts);

// Get post by ID
postsController.get("/:id", PostService.getPostById);

// Update post
postsController.patch("/:id", authentication, PostService.updatePost);

// Freeze/Unfreeze post
postsController.patch("/:id/freeze", authentication, PostService.freezePost);

// Soft delete post
postsController.delete("/:id/soft", authentication, PostService.deletePostSoft);

// Hard delete post (with cascade)
postsController.delete("/:id/hard", authentication, PostService.deletePostHard);


export  {postsController};