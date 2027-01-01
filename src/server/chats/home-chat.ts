import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";

/** The id of the one chat Slack, routines and app events write to; made again if the owner deleted it. */
export const homeChatId = async (db: PrismaClient, botId: string) => {
  const chat = await db.thread.upsert({
    where: { homeOfBotId: botId },
    create: { botId, homeOfBotId: botId },
    update: {},
    select: { id: true },
  });
  return chat.id;
};
