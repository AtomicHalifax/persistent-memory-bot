import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { botMemoryDeletes } from "~/server/bots/_utils/bot-memory-deletes";
import { memoryFolder } from "~/server/memory/memory-folder";

/** Deletes a guest with everything they said and everything the bot saved about them. An account is never touched. */
export const removeGuest = async (db: PrismaClient, userId: string) => {
  const guest = await db.user.findFirst({
    where: { id: userId, isAnonymous: true },
    select: { id: true, bots: { select: { id: true } } },
  });
  if (guest === null) return;
  await db.$transaction([
    ...guest.bots.flatMap((bot) => botMemoryDeletes(db, bot.id)),
    db.bettermemoryFile.deleteMany({
      where: {
        path: {
          startsWith: memoryFolder({
            scope: "owner",
            botId: "",
            ownerId: guest.id,
          }),
        },
      },
    }),
    db.bettermemoryIndexEntry.deleteMany({
      where: { keys: { path: ["groupId"], equals: guest.id } },
    }),
    db.user.delete({ where: { id: guest.id } }),
  ]);
};
