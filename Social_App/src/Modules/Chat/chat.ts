import { Socket } from "socket.io";
import { ChatEvents } from "./chat.events";


export const chatInitiation = (socket:Socket)=>{
    const chatEvents = new ChatEvents(socket);
    chatEvents.sendPrivateMessageEvent();
    chatEvents.getPrivateChatMessagesEvent();
    chatEvents.sendGroupMessageEvent();
    chatEvents.getGroupHistoryEvent();
    chatEvents.typingEvent();
    chatEvents.stopTypingEvent();
    chatEvents.checkOnlineStatusEvent();
}