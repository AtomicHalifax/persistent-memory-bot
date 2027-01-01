import "server-only";

import type { PrismaClient } from "~/generated/prisma/client";

/** Sets the owner's read time on a chat to now; one that is not theirs is left alone. */
export const markThreadRead = (
  db: PrismaClient,
  input: { threadId: string; ownerId: string },
) =>
  db.thread.updateMany({
    where: { id: input.threadId, bot: { ownerId: input.ownerId } },
    data: { readAt: new Date() },
  });
