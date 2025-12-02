import mongoose from "mongoose";
import { OTPType, UserGender, UserRoles,UserProvider ,IUser } from "../../Common";
import { decrypt, encrypt, generateHash, s3ClientService } from "../../utils";
const userSchema = new mongoose.Schema<IUser>({
    firstName: {
        type: String,
        required: true,
        minlength: [4,"First name must be at least 4 characters long"],
        
    },
    lastName: {
        type: String,
        required: true,
        minlength: [4,"Last name must be at least 4 characters long"],
    
    },
    email: {
        type: String,
        required: true,
        unique: true,
        index:{
            unique: true,
            name:"idx_email_unique"
        }
    },
    isVerified:{
        type:Boolean,
        default:false
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: UserRoles,
        default: UserRoles.USER
    },
    gender: {
        type: String,
        enum: UserGender,
        default: UserGender.OTHER
    },
    DOB:Date,
    profilePicture:String,
    coverPicture:String,
    provider:{
        type:String,
        enum:UserProvider,
        default:UserProvider.LOCAL
    }
    ,
    phoneNumber:String,
    googleId:String,
    isBlocked:{type:Boolean,default:false},
    twoFactorEnabled:{type:Boolean,default:false},
    newEmail:String,
    OTPs:[{
        value:{type:String,required:true},
        expiresAt:{type:Date, default:Date.now()+60*60*1000},
        type:{type:String, enum:OTPType, required:true} 
    }]
    
})
userSchema.pre("save",function(){
    if(this.isModified("password")){
        this.password = generateHash(this.password as string);
    }
    if (this.isModified("phoneNumber")){
        this.phoneNumber = encrypt(this.phoneNumber as string);
    }
    
})

userSchema.post("save",function(){
    console.log("User saved");
    
})

// userSchema.pre("findOne",function(){
//     console.log("User found",this);
// })
// userSchema.post("findOne",function(doc){
//     console.log("User found",doc);
// })

userSchema.post(/^find/, function(doc) {
    // 1. GUARD CLAUSE: Check if doc exists. 
    // If findOne returns null (user not found), stop execution here.
    if (!doc) return; 

    if ((this as unknown as { op: string }).op === 'find') {
        // Handle array of documents (find)
        if (Array.isArray(doc)) {
            doc.forEach((user: IUser) => {
                if (user.phoneNumber) {
                    user.phoneNumber = decrypt(user.phoneNumber as string);
                }
            });
        }
    } else {
        // Handle single document (findOne, findById, etc)
        if (doc.phoneNumber) {
            doc.phoneNumber = decrypt(doc.phoneNumber as string);
        }
    }
});
const s3Service = new s3ClientService();
userSchema.post("findOneAndDelete",async function(doc){
   if (doc) {
       // Delete profile picture from S3
       if (doc.profilePicture){
           await s3Service.deleteFileFromS3(doc.profilePicture as string);
       }
       
       // Cascade delete: Delete all posts by this user (which will also trigger post hooks to delete comments)
       const { PostModel } = await import('./post.model');
       await PostModel.deleteMany({ ownerId: doc._id });
       
       // Delete all comments by this user
       const { CommentModel } = await import('./comment.model');
       await CommentModel.deleteMany({ userId: doc._id });
       
       // Delete all friendships
       const { FriendshipModel } = await import('./friendship.model');
       await FriendshipModel.deleteMany({ 
           $or: [{ requestFromId: doc._id }, { requestToId: doc._id }] 
       });
   }
})

const UserModel = mongoose.model<IUser>("User",userSchema);
export  {UserModel};
