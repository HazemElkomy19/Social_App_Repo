import { Model } from "mongoose";
import { IConversation } from "../../Common";
import { BaseRepository } from "./base.repository";

export class ConversationRepository extends BaseRepository<IConversation>{
    constructor(protected _conversationModel:Model<IConversation>){
        super(_conversationModel);
    }
}
