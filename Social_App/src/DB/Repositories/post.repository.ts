import { Model } from "mongoose";
import { BaseRepository } from "./base.repository";
import { IPost } from "../../Common";
import { FilterQuery ,PaginateOptions  ,PaginateDocument} from "mongoose";
import { PostModel } from "../Models";



export class PostRepository extends BaseRepository<IPost>{
    constructor(){
        super(PostModel);
    }
    async countDocuments() {
        return await PostModel.countDocuments();
    }
    async paginateDocuments(filterQuery?:FilterQuery<IPost>, options?:PaginateOptions) {
        return await PostModel.paginate(filterQuery,options)    ;
    }
}