
import { MessagesRepository ,ConversationRepository } from "../../../DB/Repositories";
import { ConversationsModel ,MessagesModel } from "../../../DB/Models";
import { Socket } from "socket.io";
import mongoose from "mongoose";  
import { getIo, connectedSockets } from "../../../Gateways/socketIo.gateways";
import { BadRequestException } from "../../../utils";
import { sendPrivateMessageSchema, sendGroupMessageSchema } from "../chat.validation";

export class ChatService {
    protected _conversationRepository:ConversationRepository = new ConversationRepository(ConversationsModel);
    protected _messageRepository:MessagesRepository = new MessagesRepository(MessagesModel);
    
    async joinPrivateChat(socket:Socket,targetUserId:string){
        let conversation = await this._conversationRepository.findOneDocument({
            type:"direct",
            members:{$all:[socket.data.userId,targetUserId]}});
        if(!conversation){
            conversation = await this._conversationRepository.createNewDocument({type:"direct",members:[socket.data.userId,targetUserId]});
        }
        socket.join(conversation._id.toString());
        return conversation;
    }
    
    async sendPrivateMessage(socket:Socket,data:unknown){
        // Validation
        const validationResult = sendPrivateMessageSchema.safeParse(data);
        if (!validationResult.success) {
            socket.emit("server_error", { message: validationResult.error.issues[0].message });
            return;
        }

        const {text,targetUserId} = validationResult.data;
        const conversation = await this.joinPrivateChat(socket,targetUserId);
        const message = await this._messageRepository.createNewDocument({senderId:socket.data.userId,text,conversationId:conversation._id});
        
        getIo()?.to(conversation._id.toString()).emit("message-sent",message);
    }

    async getPrivateChatMessages(socket:Socket,targetUserId:string){
        const conversation = await this.joinPrivateChat(socket,targetUserId);
        const messages = await this._messageRepository.findDocuments({conversationId:conversation._id});
        socket.emit("chat-history",messages);
    }

    async joinGroupChat(socket:Socket,targetGroupId:string){
       let conversation = await this._conversationRepository.findOneDocument({type:"group",_id:targetGroupId});
       socket.join(conversation?._id?.toString() as string);
       return conversation;
    }
    
    async sendGroupMessage(socket:Socket,data:unknown){
        // Validation
        const validationResult = sendGroupMessageSchema.safeParse(data);
        if (!validationResult.success) {
            socket.emit("server_error", { message: validationResult.error.issues[0].message });
            return;
        }

        const {text,targetGroupId} = validationResult.data;
        const conversation = await this.joinGroupChat(socket,targetGroupId);
        const message = await this._messageRepository.createNewDocument({
            senderId:socket.data.userId,
            text,
            conversationId:conversation?._id?.toString() as unknown as mongoose.Types.ObjectId
        });
        
        getIo()?.to(conversation?._id?.toString()  as string).emit("message-sent",message);
    }

    async getGroupHistory(socket:Socket,targetGroupId:string){
        const messages = await this._messageRepository.findDocuments({conversationId:targetGroupId});
        socket.emit("group-chat-history",messages);
    }

    // Typing Indicators
    async typing(socket: Socket, data: unknown) {
        const { targetUserId, targetGroupId } = data as { targetUserId?: string, targetGroupId?: string };
        
        if (targetUserId) {
            const conversation = await this.joinPrivateChat(socket, targetUserId);
            socket.to(conversation._id.toString()).emit("typing", { userId: socket.data.userId, isTyping: true });
        } else if (targetGroupId) {
            const conversation = await this.joinGroupChat(socket, targetGroupId);
            socket.to(conversation?._id?.toString() as string).emit("typing", { userId: socket.data.userId, isTyping: true, groupId: targetGroupId });
        }
    }

    async stopTyping(socket: Socket, data: unknown) {
        const { targetUserId, targetGroupId } = data as { targetUserId?: string, targetGroupId?: string };
        
        if (targetUserId) {
            const conversation = await this.joinPrivateChat(socket, targetUserId);
            socket.to(conversation._id.toString()).emit("stop-typing", { userId: socket.data.userId, isTyping: false });
        } else if (targetGroupId) {
            const conversation = await this.joinGroupChat(socket, targetGroupId);
            socket.to(conversation?._id?.toString() as string).emit("stop-typing", { userId: socket.data.userId, isTyping: false, groupId: targetGroupId });
        }
    }

    // Online Status
    async checkOnlineStatus(socket: Socket, userIds: string[]) {
        const onlineStatus: Record<string, boolean> = {};
        userIds.forEach(id => {
            onlineStatus[id] = connectedSockets.has(id);
        });
        socket.emit("online-status-result", onlineStatus);
    }
}
