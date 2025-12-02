import { IFriendship } from "../../Common";
import { BaseRepository } from "./base.repository";
import { FriendshipModel } from "../Models";


export class FriendshipRepository extends BaseRepository<IFriendship>{
    constructor(){
        super(FriendshipModel);
    }
}   