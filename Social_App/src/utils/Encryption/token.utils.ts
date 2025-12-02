import jwt, { Secret, JwtPayload, VerifyOptions, SignOptions } from "jsonwebtoken";


export const generateToken = (payload: string | object | Buffer
    ,SecretOrPrivateKey:Secret = process.env.JWT_SECRET as string
    ,options?:SignOptions) :string => {
    return jwt.sign(payload,SecretOrPrivateKey,options);
}

export const verifyToken = 
(token:string,SecretOrPrivateKey:Secret = process.env.JWT_SECRET as string ,options?:VerifyOptions) 
:JwtPayload => {
    return jwt.verify(token,SecretOrPrivateKey,options) as JwtPayload;
}
