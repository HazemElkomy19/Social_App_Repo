import { Model } from "mongoose";
import { BaseRepository } from "./base.repository";
import { IMessage } from "../../Common";


export class MessagesRepository extends BaseRepository<IMessage>{
    constructor(protected _messagesModel:Model<IMessage>){
        super(_messagesModel);
    }
}   