import { z } from "zod";
import { webChatId } from "~/server/channels/web-chat.schema";
import { chatTitleInput } from "~/server/chats/chat-title.schema";

export const renameChatInput = z.object({
  threadId: webChatId,
  title: chatTitleInput,
});
export const renameChatOutput = z.object({ ok: z.literal(true) });
