import { ChatService } from "./Services/chat.service";
import { Socket } from "socket.io";

export class ChatEvents {

    private chatService:ChatService = new ChatService();
    constructor (private socket:Socket){

    }
    sendPrivateMessageEvent(){
        this.socket.on('send-private-message',(data)=>this.chatService.sendPrivateMessage(this.socket,data))
    }
    getPrivateChatMessagesEvent(){
        this.socket.on('get-chat-history',(data)=>this.chatService.getPrivateChatMessages(this.socket,data))
    }
    sendGroupMessageEvent(){
        this.socket.on('send-group-message',(data)=>this.chatService.sendGroupMessage(this.socket,data))
    }

    getGroupHistoryEvent(){
        this.socket.on('get-group-chat',(data)=>this.chatService.getGroupHistory(this.socket,data))
    }
    
    typingEvent() {
        this.socket.on('typing', (data) => this.chatService.typing(this.socket, data));
    }

    stopTypingEvent() {
        this.socket.on('stop-typing', (data) => this.chatService.stopTyping(this.socket, data));
    }

    checkOnlineStatusEvent() {
        this.socket.on('check-online-status', (userIds: string[]) => this.chatService.checkOnlineStatus(this.socket, userIds));
    }
}