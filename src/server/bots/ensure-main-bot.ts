import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { createMainBot } from "~/server/bots/create-main-bot";
import { OneBotPerAccountError } from "~/server/bots/errors";
import { findMainBot } from "~/server/bots/_utils/find-main-bot";

const nemi = { name: "Nemi", palette: "teal", shape: "star" } as const;

/** The account's one bot, made on the first visit so nobody has to set anything up. */
export const ensureMainBot = async (
  db: PrismaClient,
  owner: { id: string; name: string },
): Promise<{ id: string }> => {
  const existing = await findMainBot(db, owner.id);
  if (existing !== null) return existing;
  try {
    return await createMainBot(db, owner, nemi);
  } catch (error) {
    // Another tab made it first.
    const winner =
      error instanceof OneBotPerAccountError
        ? await findMainBot(db, owner.id)
        : null;
    if (winner === null) throw error;
    return winner;
  }
};
