import { Router } from "express";
import { Multer } from "../../../Middlewares/multer.middleware";
import profileService  from "../Services/profile.service";
import { authentication } from "../../../Middlewares";

const profileController = Router();

// Profile management
profileController.post("/profile-picture", authentication, Multer().single("profilePicture"), profileService.uploadProfilePicture);
profileController.post("/renew-sign-url", authentication, profileService.renewProfilePicture);
profileController.delete("/delete-account", authentication, profileService.deleteAccount);
profileController.put("/update-profile/:_id", profileService.updateProfile);
profileController.get("/get-profile/:_id", profileService.getProfileData);
profileController.get("/list-users", profileService.listUsers);

// Friendship management
profileController.post("/send-friend-request", authentication, profileService.sendFriendShipRequest);
profileController.get("/list-friend-requests", authentication, profileService.listFriendshipRequests);
profileController.patch("/respond-to-friend-requests", authentication, profileService.respondToFriendshipRequest);
profileController.delete("/unfriend", authentication, profileService.unfriend);
profileController.delete("/friend-request/:requestId", authentication, profileService.deleteFriendRequest);

// Group management
profileController.post("/create-group", authentication, profileService.createGroup);

// User blocking (Admin features)
profileController.patch("/block/:id", authentication, profileService.blockUser);
profileController.patch("/unblock/:id", authentication, profileService.unblockUser);


export  {profileController};
