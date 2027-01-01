import { z } from "zod";
import { webChatId } from "~/server/channels/web-chat.schema";

export const markChatReadInput = z.object({ threadId: webChatId });
export const markChatReadOutput = z.object({ ok: z.literal(true) });
