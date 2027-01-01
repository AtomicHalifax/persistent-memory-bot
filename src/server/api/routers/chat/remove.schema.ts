import { z } from "zod";
import { webChatId } from "~/server/channels/web-chat.schema";

export const removeChatInput = z.object({ threadId: webChatId });
export const removeChatOutput = z.object({ ok: z.literal(true) });
