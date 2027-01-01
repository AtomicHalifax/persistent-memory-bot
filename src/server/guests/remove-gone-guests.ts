import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { removeGuest } from "~/server/guests/remove-guest";

const perTick = 20;

/** Deletes guests whose visit has run out, a few at a time. Nobody can open those chats again, so nothing is lost. */
export const removeGoneGuests = async (db: PrismaClient, now: Date) => {
  const gone = await db.user.findMany({
    where: {
      isAnonymous: true,
      // Not one that is being made right now, before its session exists.
      createdAt: { lt: new Date(now.getTime() - 60 * 60 * 1000) },
      sessions: { none: { expiresAt: { gt: now } } },
    },
    orderBy: { createdAt: "asc" },
    take: perTick,
    select: { id: true },
  });
  for (const guest of gone) await removeGuest(db, guest.id);
};
