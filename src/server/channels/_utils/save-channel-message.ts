import "server-only";
import { generateId } from "ai";
import type { PrismaClient } from "~/generated/prisma/client";
import type { ChannelId } from "~/modules/channels/types";
import { persistMessages } from "~/server/agent/persist-messages";
import { homeChatId } from "~/server/chats/home-chat";

/** Saves a channel message to the bot's home chat and returns the thread's id. */
export const saveChannelMessage = async (
  db: PrismaClient,
  input: { botId: string; channel: ChannelId; text: string },
) => {
  const threadId = await homeChatId(db, input.botId);
  await persistMessages(db, {
    threadId,
    channel: input.channel,
    speakerBotId: input.botId,
    messages: [
      {
        id: generateId(),
        role: "user",
        parts: [{ type: "text", text: input.text }],
      },
    ],
  });
  return threadId;
};
