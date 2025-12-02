import { z } from "zod";

export const sendPrivateMessageSchema = z.object({
    text: z.string().min(1, "Message cannot be empty"),
    targetUserId: z.string().min(1, "Target user ID is required")
});

export const sendGroupMessageSchema = z.object({
    text: z.string().min(1, "Message cannot be empty"),
    targetGroupId: z.string().min(1, "Target group ID is required")
});
