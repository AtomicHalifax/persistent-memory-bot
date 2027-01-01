import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { assertBotIdle } from "~/server/bots/assert-bot-idle";
import { NotFoundError } from "~/server/errors";

/** Deletes one of the owner's chats with its messages, so the bot can no longer look them up. Refused while it is working. */
export const removeChat = async (
  db: PrismaClient,
  input: { threadId: string; ownerId: string; now: Date },
) => {
  const chat = await db.thread.findFirst({
    where: { id: input.threadId, bot: { ownerId: input.ownerId } },
    select: { id: true, bot: { select: { id: true, name: true } } },
  });
  if (chat === null) throw new NotFoundError("conversation");
  await assertBotIdle(db, chat.bot, input.now);
  await db.thread.delete({ where: { id: chat.id } });
};
