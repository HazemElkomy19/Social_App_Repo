import { Model } from "mongoose";
import { BaseRepository } from "./base.repository";
import { IComment } from "../../Common";

export class CommentRepository extends BaseRepository<IComment>{
    constructor(protected _commentModel:Model<IComment>){
        super(_commentModel);
    }
}