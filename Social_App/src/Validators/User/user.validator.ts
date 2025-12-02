import { z } from "zod";
import {  UserGender } from "../../Common";
import { isValidObjectId } from "mongoose";
 const signUpValidator = {
    body:z.strictObject({
        firstName:z.string().min(3).max(20),
        lastName:z.string().min(3).max(20),
        email:z.email(),
        password:z.string(),
        passwordConfirmation:z.string(),
        gender:z.enum(UserGender),
        DOB:z.date().optional(),
        phoneNumber:z.string().min(11).max(11),
        userId:z.string().optional(),
        
    }).superRefine((val,cxt)=>{
        if(val.passwordConfirmation !== val.password){
            cxt.addIssue({
                code:z.ZodIssueCode.custom,
                path:["passwordConfirmation"],
                message:"Passwords do not match"
            })
        }
        if(val.userId && !isValidObjectId(val.userId)){
            cxt.addIssue({
                code:z.ZodIssueCode.custom,
                path:["userId"],
                message:"Invalid user id"
            })
        }
    })
}
export {signUpValidator};
