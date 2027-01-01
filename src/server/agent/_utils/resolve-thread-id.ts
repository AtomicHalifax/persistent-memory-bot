import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import type { RunSource } from "~/server/agent/run-source";
import { homeChatId } from "~/server/chats/home-chat";
import { NotFoundError } from "~/server/errors";

/** A chat turn belongs to the caller's thread (an @name reply too), which must be the owner's; any other turn to the bot's home chat. */
export const resolveThreadId = async (
  db: PrismaClient,
  bot: { id: string; ownerId: string },
  source: RunSource,
) => {
  if (source.kind === "chat") {
    const thread = await db.thread.findFirst({
      where: { id: source.threadId, bot: { ownerId: bot.ownerId } },
      select: { id: true },
    });
    if (thread === null) throw new NotFoundError("conversation");
    return thread.id;
  }
  return homeChatId(db, bot.id);
};
