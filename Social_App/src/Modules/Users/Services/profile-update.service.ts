import { NextFunction, Request, Response } from "express";
import { IRequest } from "../../../Common";
import { UserRepository } from "../../../DB/Repositories/user.repository";
import { LikeRepository } from "../../../DB/Repositories/like.repository";
import { UserModel, LikeModel } from "../../../DB/Models";
import { BadRequestException, successResponse, generateHash } from "../../../utils";
import { OTPType } from "../../../Common/enums/user.enum";
import { localEmitter } from "../../../utils/Services/sendEmail.utils";
import { compareSync } from "bcrypt";
import { Types } from "mongoose";

class ProfileUpdateService {
    private userRepo = new UserRepository(UserModel);
    private likeRepo = new LikeRepository();

    // 1. UPDATE BASIC INFO (firstName, lastName, gender, DOB, phoneNumber)
    updateBasicInfo = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { firstName, lastName, gender, DOB, phoneNumber } = req.body;

        const updateData: any = {};
        if (firstName) updateData.firstName = firstName;
        if (lastName) updateData.lastName = lastName;
        if (gender) updateData.gender = gender;
        if (DOB) updateData.DOB = DOB;
        if (phoneNumber) updateData.phoneNumber = phoneNumber;

        if (Object.keys(updateData).length === 0) {
            throw next(new BadRequestException("No data provided for update"));
        }

        const updatedUser = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            updateData,
            { new: true }
        );

        if (!updatedUser) {
            throw next(new BadRequestException("User not found"));
        }

        return res.json(successResponse("Basic info updated successfully", 200, updatedUser));
    }

    // 2. REQUEST EMAIL UPDATE (Step 1: Send OTP to new email)
    requestEmailUpdate = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id, email: currentEmail } } = (req as unknown as IRequest).loggedInUser;
        const { newEmail } = req.body;

        if (!newEmail) {
            throw next(new BadRequestException("New email is required"));
        }

        if (newEmail === currentEmail) {
            throw next(new BadRequestException("New email must be different from current email"));
        }

        // Check if email already exists
        const existingUser = await this.userRepo.findOneDocument({ email: newEmail });
        if (existingUser) {
            throw next(new BadRequestException("Email already in use"));
        }

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Send OTP to new email
        localEmitter.emit('sendEmail', {
            to: newEmail,
            subject: "Verify your new email",
            content: `Your email verification code is: ${otp}. This code will expire in 1 hour.`
        });

        // Store OTP and new email temporarily
        const emailUpdateOTP = {
            value: generateHash(otp),
            expiresAt: Date.now() + 60 * 60 * 1000, // 1 hour
            type: OTPType.EMAIL_UPDATE
        };

        await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            {
                newEmail: newEmail,
                $push: { OTPs: emailUpdateOTP }
            }
        );

        return res.json(successResponse("Verification code sent to new email", 200, { newEmail }));
    }

    // 3. CONFIRM EMAIL UPDATE (Step 2: Verify OTP and update email)
    confirmEmailUpdate = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { otp } = req.body;

        if (!otp) {
            throw next(new BadRequestException("OTP is required"));
        }

        const user = await this.userRepo.findDocumentById(new Types.ObjectId(_id));
        if (!user || !user.newEmail) {
            throw next(new BadRequestException("No pending email update found"));
        }

        // Find all valid OTPs
        const validOTPs = user.OTPs?.filter(
            (otpData) => otpData.type === OTPType.EMAIL_UPDATE && otpData.expiresAt > Date.now()
        );

        if (!validOTPs || validOTPs.length === 0) {
            throw next(new BadRequestException("OTP expired or not found"));
        }

        // Check if ANY of the valid OTPs match
        const matchingOTP = validOTPs.find(otpData => compareSync(otp.toString(), otpData.value));

        if (!matchingOTP) {
            throw next(new BadRequestException("Invalid OTP"));
        }

        // Update email and clear temporary data
        const updatedUser = await this.userRepo.updateOneDocument(
            { _id: new Types.ObjectId(_id) },
            {
                email: user.newEmail,
                $unset: { newEmail: "" },
                $pull: { OTPs: { type: OTPType.EMAIL_UPDATE } }
            },
            { new: true }
        );

        return res.json(successResponse("Email updated successfully", 200, updatedUser));
    }

    // 4. UPDATE PASSWORD
    updatePassword = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            throw next(new BadRequestException("Current password and new password are required"));
        }

        if (currentPassword === newPassword) {
            throw next(new BadRequestException("New password must be different from current password"));
        }

        const user = await this.userRepo.findDocumentById(new Types.ObjectId(_id));
        if (!user) {
            throw next(new BadRequestException("User not found"));
        }

        // Verify current password
        const isPasswordValid = compareSync(currentPassword, user.password);
        if (!isPasswordValid) {
            throw next(new BadRequestException("Current password is incorrect"));
        }

        // Update password (will be hashed by pre-save hook)
        user.password = newPassword;
        await user.save();

        return res.json(successResponse("Password updated successfully", 200, { message: "Password changed" }));
    }

    // 5. LIKE POST OR COMMENT
    likeItem = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { refId, onModel } = req.body; // refId is the post or comment ID, onModel is "Post" or "Comment"

        if (!refId || !onModel) {
            throw next(new BadRequestException("refId and onModel are required"));
        }

        if (!["Post", "Comment"].includes(onModel)) {
            throw next(new BadRequestException("onModel must be 'Post' or 'Comment'"));
        }

        // Check if already liked
        const existingLike = await this.likeRepo.findOneDocument({
            userId: new Types.ObjectId(_id),
            refId: new Types.ObjectId(refId),
            onModel
        });

        if (existingLike) {
            throw next(new BadRequestException("You already liked this item"));
        }

        // Create like
        const like = await this.likeRepo.createNewDocument({
            userId: new Types.ObjectId(_id),
            refId: new Types.ObjectId(refId),
            onModel
        });

        // Get like count
        const likeCount = await this.likeRepo.countDocuments({ refId: new Types.ObjectId(refId), onModel });

        return res.json(successResponse("Item liked successfully", 200, { like, likeCount }));
    }

    // 6. UNLIKE POST OR COMMENT
    unlikeItem = async (req: Request, res: Response, next: NextFunction) => {
        const { user: { _id } } = (req as unknown as IRequest).loggedInUser;
        const { refId, onModel } = req.body;

        if (!refId || !onModel) {
            throw next(new BadRequestException("refId and onModel are required"));
        }

        const deletedLike = await this.likeRepo.deleteOneDocument({
            userId: new Types.ObjectId(_id),
            refId: new Types.ObjectId(refId),
            onModel
        });

        if (!deletedLike) {
            throw next(new BadRequestException("Like not found"));
        }

        // Get like count
        const likeCount = await this.likeRepo.countDocuments({ refId: new Types.ObjectId(refId), onModel });

        return res.json(successResponse("Item unliked successfully", 200, { likeCount }));
    }

    // 7. GET LIKE COUNT FOR AN ITEM
    getLikeCount = async (req: Request, res: Response, next: NextFunction) => {
        const { refId, onModel } = req.query;

        if (!refId || !onModel) {
            throw next(new BadRequestException("refId and onModel are required"));
        }

        const likeCount = await this.likeRepo.countDocuments({
            refId: new Types.ObjectId(refId as string),
            onModel: onModel as string
        });

        return res.json(successResponse("Like count fetched successfully", 200, { likeCount }));
    }
}

export default new ProfileUpdateService();
