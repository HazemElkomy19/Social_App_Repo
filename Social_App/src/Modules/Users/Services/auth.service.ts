import { IUser ,IRequest } from "../../../Common";
import { NextFunction, Request, Response } from "express";
import { UserRepository ,BlackListedTokensRepository } from "../../../DB/Repositories";
import { UserModel ,BlackListedTokensModel } from "../../../DB/Models";
import { encrypt,generateHash,localEmitter } from "../../../utils";
import { OTPType } from "../../../Common/enums/user.enum";
import { compareSync } from "bcrypt";
import { generateToken , BadRequestException ,successResponse } from "../../../utils";
import uuid from "uuid";
import { SignUpBodyType } from "../../../Common";


class AuthService {
    private userRepo:UserRepository=new UserRepository(UserModel);
    private blackListedTokensRepo:BlackListedTokensRepository=new BlackListedTokensRepository(BlackListedTokensModel);
    
    signUp = async (req:Request,res:Response,next:NextFunction) => {
        const {firstName,lastName,email,password,gender,DOB,phoneNumber}:SignUpBodyType=req.body;

        const user = await this.userRepo.findOneDocument({email},"email");
        if(user){
            throw next(new BadRequestException("User already exists",{invalidEmail:email}));
        }
        
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        localEmitter.emit('sendEmail', {
            to:email,
            subject:"Verify your email",
            content:"Your verification code is: " + otp
        })

        const confirmationOTP = {
            value:generateHash(otp),
            expiresAt:Date.now()+60*60*1000,
            type:OTPType.CONFIRMATION
        }
        const newUser = await this.userRepo.createNewDocument({
            firstName,
            lastName,
            email,
            password,
            gender,
            DOB,
            phoneNumber,
            OTPs:[confirmationOTP]
        });
        
        return res.status(201).json(successResponse("User created successfully",201,newUser));
    }





    signIn = async (req:Request,res:Response,next:NextFunction) => {
        try {
        const { email, password } = req.body;
        const user:IUser | null = await this.userRepo.findOneDocument({ email });
        if (!user) {
        return res.status(404).json({ message: "User not found" });
        }
        const isPasswordMatched = compareSync(password,user.password);
        if(!isPasswordMatched){
        return res.status(404).json({ message: "Invalid email or password" });
        }
        
        // Check if 2FA is enabled
        if (user.twoFactorEnabled) {
            // Generate OTP for 2FA
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            
            localEmitter.emit('sendEmail', {
                to: email,
                subject: "Your Login Verification Code",
                content: `Your login verification code is: ${otp}. This code will expire in 10 minutes. If you did not attempt to log in, please ignore this email.`
            });
            
            // Store OTP
            const loginOTP = {
                value: generateHash(otp),
                expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
                type: OTPType.TWO_FACTOR_AUTH
            };
            
            await this.userRepo.updateOneDocument(
                { _id: user._id },
                { $push: { OTPs: loginOTP } }
            );
            
            return res.status(200).json(successResponse(
                "Verification code sent to your email",
                200,
                { requires2FA: true, email: user.email }
            ));
        }
            
        // If 2FA is not enabled, proceed with normal login
        const token = generateToken({_id:user._id, email:user.email,firstName:user.firstName,lastName:user.lastName , provider:user.provider , role:user.role},process.env.JWT_SECRET as string,{
        expiresIn:"1d",
        jwtid:uuid.v4(),
        })  
        const refreshToken = generateToken({_id:user._id, email:user.email,firstName:user.firstName,lastName:user.lastName},process.env.JWT_SECRET_REFRESH as string,{
        expiresIn:"7d",
        jwtid:uuid.v4(),
        })
        
        return res.status(200).json(successResponse("User signed in successfully", 200, { token, refreshToken }));
        } catch (error) {
        res.status(500).json({ message: "Internal server error", error:error });
        }

        }





    logout = async (req:Request,res:Response,next:NextFunction) => {
        const {token:{jti , exp}} = (req as unknown as IRequest).loggedInUser;
        const blackListedToken = await this.blackListedTokensRepo.createNewDocument({tokenId:jti,expiresAt:new Date(exp || Date.now()+600000)});
        return res.status(200).json({ message: "User logged out successfully" , data:blackListedToken});
    }    
}
export default new AuthService();