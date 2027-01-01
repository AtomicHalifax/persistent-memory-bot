import "server-only";
import type { UIMessage } from "ai";
import { z } from "zod";
import type { ChannelId } from "~/generated/prisma/enums";
import type { PrismaClient } from "~/generated/prisma/client";
import { messageMetadataSchema } from "~/server/agent/message-metadata.schema";
import { titleFromMessage } from "~/server/chats/chat-title";

// Round-trips through JSON so `undefined` fields drop out, then checks the result is JSON.
const partsJsonSchema = z.array(z.json());

/**
 * Saves a turn's messages, keyed by the UIMessage id so callers can repeat them safely:
 * a user message that already exists is left alone, an assistant message gets its latest parts and metadata.
 * The chat moves to the top of the list, and a new one takes its title from the first user message.
 */
export const persistMessages = async (
  db: PrismaClient,
  input: {
    threadId: string;
    channel: ChannelId | null;
    speakerBotId: string;
    messages: UIMessage[];
  },
) => {
  if (input.messages.length === 0) return;
  const firstSaid = input.messages.find(({ role }) => role === "user");
  const title = firstSaid === undefined ? null : titleFromMessage(firstSaid);
  const thread = { id: input.threadId };
  await db.$transaction([
    db.thread.update({ where: thread, data: { lastMessageAt: new Date() } }),
    // The home chat keeps its own name, since Slack and routines fill it.
    ...(title === null
      ? []
      : [
          db.thread.updateMany({
            where: { ...thread, title: null, homeOfBotId: null },
            data: { title },
          }),
        ]),
    ...input.messages.map((message) => {
      const parts = partsJsonSchema.parse(
        JSON.parse(JSON.stringify(message.parts)),
      );
      const metadata = messageMetadataSchema.optional().parse(message.metadata);
      const isAssistant = message.role === "assistant";
      return db.message.upsert({
        where: { id: message.id },
        create: {
          id: message.id,
          threadId: input.threadId,
          botId: isAssistant ? input.speakerBotId : null,
          channel: input.channel,
          role: message.role,
          parts,
          metadata,
        },
        update: isAssistant ? { parts, metadata } : {},
      });
    }),
  ]);
};
