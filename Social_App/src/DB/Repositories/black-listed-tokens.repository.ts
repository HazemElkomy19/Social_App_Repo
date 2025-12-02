
import { BaseRepository } from "./base.repository";
import { IBlackListedToken } from "../../Common";
import { BlackListedTokensModel } from "../Models/black-listed-tokens.model";
import { Model } from "mongoose";

export class BlackListedTokensRepository extends BaseRepository<IBlackListedToken>{
    constructor(protected _blackListedTokensModel:Model<IBlackListedToken>){
        super(_blackListedTokensModel);
    }
}   