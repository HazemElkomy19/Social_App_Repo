import { Request, Response, NextFunction } from "express";
import { UserRepository, BlackListedTokensRepository } from "../DB/Repositories";
import { UserModel, BlackListedTokensModel } from "../DB/Models";
import { verifyToken, BadRequestException } from "../utils";
import { IRequest } from "../Common";
import jwt, { JwtPayload } from "jsonwebtoken";

const userRepo = new UserRepository(UserModel);
const blackListedTokensRepo = new BlackListedTokensRepository(BlackListedTokensModel);

export const authentication = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { authorization: accessToken } = req.headers;
        
        if (!accessToken) {
            // changed 'throw next' to 'return next' for better express handling
            return next(new BadRequestException("please login first")); 
        }

        let token = accessToken;

        // FIX: Check if the token string actually has a prefix (contains a space)
        if (accessToken.includes(" ")) {
            const [prefix, extractedToken] = accessToken.split(" ");
            
            // Only validate prefix if it exists in the header
            if (process.env.TOKEN_PREFIX && prefix !== process.env.TOKEN_PREFIX) {
                return res.status(401).json({ message: "invalid token prefix" });
            }
            token = extractedToken;
        }
        // Else: If no space, we assume the whole header is the token (This matches your Frontend)

        const decodedData = verifyToken(token, process.env.JWT_SECRET as string);
        
        if (!decodedData || !decodedData._id) {
            return res.status(401).json({ message: "invalid payload" });
        }

        const blackListedToken = await blackListedTokensRepo.findOneDocument({ tokenId: decodedData.jti });
        if (blackListedToken) {
            return res.status(401).json({ message: "your session is expired" });
        }

        const user = await userRepo.findDocumentById(decodedData._id, "-password");
        if (!user) {
            return res.status(404).json({ message: "please register first" });
        }

        (req as unknown as IRequest).loggedInUser = { user, token: decodedData as JwtPayload };
        next();
        
    } catch (error) {
        // Catch verifyToken errors (like expired/malformed tokens)
        return res.status(401).json({ message: "Authentication failed", error: error });
    }
}