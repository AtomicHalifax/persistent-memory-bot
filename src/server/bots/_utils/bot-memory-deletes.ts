import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { encodeMemoryId } from "~/server/memory/_utils/encode-memory-id";

/** What deletes a bot's files, transcripts and their search entries, for a transaction; they don't cascade with its row. */
export const botMemoryDeletes = (db: PrismaClient, botId: string) => {
  const memoryId = encodeMemoryId(botId);
  return [
    db.bettermemoryFile.deleteMany({
      where: { path: { startsWith: `users/${memoryId}/` } },
    }),
    db.bettermemoryMessage.deleteMany({
      where: { owner: `transcripts/users/${memoryId}/` },
    }),
    db.bettermemoryIndexEntry.deleteMany({
      where: { keys: { path: ["userId"], equals: botId } },
    }),
  ];
};
