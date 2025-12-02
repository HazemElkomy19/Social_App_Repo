import { Router } from "express";
import ProfileUpdateService from "../Services/profile-update.service";
import TwoFactorAuthService from "../Services/two-factor.service";
import { authentication } from "../../../Middlewares/authentication.middleware";

const profileUpdateController = Router();

// Basic Info Update
profileUpdateController.patch("/update-basic-info", authentication, ProfileUpdateService.updateBasicInfo);

// Email Update (2 steps)
profileUpdateController.post("/request-email-update", authentication, ProfileUpdateService.requestEmailUpdate);
profileUpdateController.post("/confirm-email-update", authentication, ProfileUpdateService.confirmEmailUpdate);

// Password Update
profileUpdateController.patch("/update-password", authentication, ProfileUpdateService.updatePassword);

// Like/Unlike
profileUpdateController.post("/like", authentication, ProfileUpdateService.likeItem);
profileUpdateController.delete("/unlike", authentication, ProfileUpdateService.unlikeItem);
profileUpdateController.get("/like-count", ProfileUpdateService.getLikeCount);

// 2-Step Verification
profileUpdateController.post("/2fa/enable-request", authentication, TwoFactorAuthService.requestEnable2FA);
profileUpdateController.post("/2fa/enable-confirm", authentication, TwoFactorAuthService.confirmEnable2FA);
profileUpdateController.post("/2fa/disable", authentication, TwoFactorAuthService.disable2FA);

export { profileUpdateController };
