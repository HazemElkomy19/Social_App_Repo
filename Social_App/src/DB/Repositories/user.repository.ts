
import { IUser } from "../../Common";
import { BaseRepository } from "./base.repository";
import { Model } from "mongoose";



export class UserRepository extends BaseRepository<IUser>{
    constructor(protected _usermodel:Model<IUser>){
        super(_usermodel);
    }
}