import { Router } from "express";
import AuthService from "../Services/auth.service";
import TwoFactorAuthService from "../Services/two-factor.service";
import { authentication , validationMiddleware } from "../../../Middlewares";
import { signUpValidator } from "../../../Validators";
const authController = Router();
authController.post("/signup", AuthService.signUp);
authController.post("/signin", AuthService.signIn);
authController.post("/signin-confirm", TwoFactorAuthService.login2FAStep2); // 2FA Login confirmation
authController.post("/logout", authentication,AuthService.logout);







export  {authController};
