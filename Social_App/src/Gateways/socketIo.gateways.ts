import { Server, Socket } from "socket.io";
import { Server as httpServer } from "http"
import { verifyToken } from "../utils";
import { chatInitiation } from "../Modules/Chat/chat";

export const connectedSockets = new Map<string, string[]>();
let io: Server | null = null;

function socketAuthentication(socket: Socket, next: Function) {
    try {
        // CORRECTION 1: Check for 'authorization' (matching frontend) or 'token'
        const token = socket.handshake.auth.authorization || socket.handshake.auth.token;
        
        // CORRECTION 2: Handle missing token explicitly
        if (!token) {
            return next(new Error("Authentication error: Token is required"));
        }

        const decodedData = verifyToken(token, process.env.JWT_SECRET as string);
        
        socket.data = { userId: decodedData._id, firstName: decodedData.firstName, lastName: decodedData.lastName };
        
        const userTabs = connectedSockets.get(socket.data.userId);
        if (!userTabs) {
            connectedSockets.set(socket.data.userId, [socket.id]);
        }
        else {
            userTabs.push(socket.id);
        }
        console.log(socket);
        console.log(decodedData);
        socket.emit("connected", { user: { _id: socket.data.userId, firstName: decodedData.firstName, lastName: decodedData.lastName } });
        next();

    } catch (error) {
        // CORRECTION 3: Catch errors so the server doesn't crash
        console.log("Socket Auth Error:", error);
        next(new Error("Authentication error: Invalid Token"));
    }
}

function socketDisconnection(socket: Socket) {
    socket.on("disconnect", () => {
        // Add optional chaining just in case socket.data is empty due to auth failure
        const userId = socket.data?.userId; 
        if(!userId) return;

        let userTabs = connectedSockets.get(userId);
        if (userTabs && userTabs.length) {
            // Filter returns a new array, need to re-assign or splice
            userTabs = userTabs.filter((tab) => tab !== socket.id);
            connectedSockets.set(userId, userTabs); // Update the map

            if (!userTabs.length) {
                connectedSockets.delete(userId);
            }
        }
        socket.broadcast.emit("disconnect_user", { userId, socketId: socket.id });
    })
}

export const ioInitializer = (server: httpServer) => {
     io = new Server(server, {
        cors: {
            origin: "*"
        }
    });
    io.use(socketAuthentication);
    io.on("connection", (socket) => {
        console.log("a user connected");
        console.log(socket.id);
        chatInitiation(socket);
        socketDisconnection(socket);
    })
}

export const getIo = () => {
    try {
        if (!io) {
            throw new Error("Socket.io is not initialized");
        }
        return io;
    } catch (error) {
        console.log(error);
    }
}