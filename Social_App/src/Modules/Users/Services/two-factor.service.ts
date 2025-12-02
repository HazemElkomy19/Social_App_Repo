import { NextFunction, Request, Response } from "express";
import { IRequest, IUser } from "../../../Common";
import { UserRepository } from "../../../DB/Repositories/user.repository";
import { UserModel } from "../../../DB/Models";
import { BadRequestException, successResponse, generateHash, generateToken } from "../../../utils";
import { OTPType } from "../../../Common/enums/user.enum";
import { localEmitter } from "../../../utils/Services/sendEmail.utils";
import { compareSync } from "bcrypt";
import { Types } from "mongoose";
import uuid from "uuid";

class TwoFactorAuthService {
    private userRepo = new UserRepository(UserModel);

    // 1. ENABLE 2FA - Step 1: Request OTP
    requestEnable2FA = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id, email } } = (req as unknown as IRequest).loggedInUser;

        const user = await this.userRepo.findDocumentById(new Types.ObjectId(_id));
        if (!user) {
            throw next(new BadRequestException("User not found"));
        }

        if (user.twoFactorEnabled) {
            throw next(new BadRequestException("2-step verification is already enabled"));
        }

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Send OTP to user's email
        localEmitter.emit('sendEmail', {
            to: email,
            subject: "Enable 2-Step Verification",
            content: `Your verification code to enable 2-step verification is: ${otp}. This code will expire in 1 hour.`
        });

        // Store OTP
        const twoFactorOTP = {
            value: generateHash(otp),
            expiresAt: Date.now() + 60 * 60 * 1000, // 1 hour
            type: OTPType.TWO_FACTOR_AUTH
        };

        await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            { $push: { OTPs: twoFactorOTP } }
        );

        return res.json(successResponse("Verification code sent to your email", 200, { message: "Check your email for OTP" }));
    }

    // 2. ENABLE 2FA - Step 2: Verify OTP and Enable
    confirmEnable2FA = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { otp } = req.body;

        if (!otp) {
            throw next(new BadRequestException("OTP is required"));
        }

        const user = await this.userRepo.findDocumentById(new Types.ObjectId(_id));
        if (!user) {
            throw next(new BadRequestException("User not found"));
        }

        if (user.twoFactorEnabled) {
            throw next(new BadRequestException("2-step verification is already enabled"));
        }

        // Find all valid OTPs
        const validOTPs = user.OTPs?.filter(
            (otpData) => otpData.type === OTPType.TWO_FACTOR_AUTH && otpData.expiresAt > Date.now()
        );

        if (!validOTPs || validOTPs.length === 0) {
            throw next(new BadRequestException("OTP expired or not found"));
        }

        // Check if ANY of the valid OTPs match
        const matchingOTP = validOTPs.find(otpData => compareSync(otp.toString(), otpData.value));

        if (!matchingOTP) {
            throw next(new BadRequestException("Invalid OTP"));
        }

        // Enable 2FA and remove OTP
        const updatedUser = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            {
                twoFactorEnabled: true,
                $pull: { OTPs: { type: OTPType.TWO_FACTOR_AUTH } }
            },
            { new: true }
        );

        return res.json(successResponse("2-step verification enabled successfully", 200, updatedUser));
    }

    // 3. DISABLE 2FA
    disable2FA = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { password } = req.body;

        if (!password) {
            throw next(new BadRequestException("Password is required to disable 2-step verification"));
        }

        const user = await this.userRepo.findDocumentById(new Types.ObjectId(_id));
        if (!user) {
            throw next(new BadRequestException("User not found"));
        }

        if (!user.twoFactorEnabled) {
            throw next(new BadRequestException("2-step verification is not enabled"));
        }

        // Verify password
        const isPasswordValid = compareSync(password, user.password);
        if (!isPasswordValid) {
            throw next(new BadRequestException("Incorrect password"));
        }

        // Disable 2FA
        const updatedUser = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            { twoFactorEnabled: false },
            { new: true }
        );

        return res.json(successResponse("2-step verification disabled successfully", 200, updatedUser));
    }

    // 4. LOGIN WITH 2FA - Step 1: Initial Login (validates credentials, sends OTP if 2FA enabled)
    // This method will be integrated into the Auth Service
    login2FAStep1 = async (email: string, password: string): Promise<{ user: IUser, requires2FA: boolean }> => {
        const user: IUser | null = await this.userRepo.findOneDocument({ email });
        if (!user) {
            throw new BadRequestException("User not found");
        }

        const isPasswordMatched = compareSync(password, user.password);
        if (!isPasswordMatched) {
            throw new BadRequestException("Invalid email or password");
        }

        // If 2FA is not enabled, return success
        if (!user.twoFactorEnabled) {
            return { user, requires2FA: false };
        }

        // If 2FA is enabled, generate and send OTP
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

        return { user, requires2FA: true };
    }

    // 5. LOGIN WITH 2FA - Step 2: Verify OTP and Issue Tokens
    login2FAStep2 = async (req: Request, res: Response, next: NextFunction) => {
        const { email, otp } = req.body;

        if (!email || !otp) {
            throw next(new BadRequestException("Email and OTP are required"));
        }

        const user = await this.userRepo.findOneDocument({ email });
        if (!user) {
            throw next(new BadRequestException("User not found"));
        }

        if (!user.twoFactorEnabled) {
            throw next(new BadRequestException("2-step verification is not enabled for this account"));
        }

        // Find all valid OTPs
        const validOTPs = user.OTPs?.filter(
            (otpData) => otpData.type === OTPType.TWO_FACTOR_AUTH && otpData.expiresAt > Date.now()
        );

        if (!validOTPs || validOTPs.length === 0) {
            throw next(new BadRequestException("OTP expired or not found"));
        }

        // Check if ANY of the valid OTPs match
        const matchingOTP = validOTPs.find(otpData => compareSync(otp.toString(), otpData.value));

        if (!matchingOTP) {
            throw next(new BadRequestException("Invalid OTP"));
        }

        // Generate tokens
        const token = generateToken(
            {
                _id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                provider: user.provider,
                role: user.role
            },
            process.env.JWT_SECRET as string,
            { expiresIn: "1d", jwtid: uuid.v4() }
        );

        const refreshToken = generateToken(
            { _id: user._id, email: user.email, firstName: user.firstName, lastName: user.lastName },
            process.env.JWT_SECRET_REFRESH as string,
            { expiresIn: "7d", jwtid: uuid.v4() }
        );

        // Remove used OTP
        await this.userRepo.updateOneDocument(
            { _id: user._id },
            { $pull: { OTPs: { type: OTPType.TWO_FACTOR_AUTH } } }
        );

        return res.status(200).json(
            successResponse("Login successful", 200, { token, refreshToken })
        );
    }
}

export default new TwoFactorAuthService();
