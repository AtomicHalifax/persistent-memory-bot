import "server-only";
import { Prisma, type PrismaClient } from "~/generated/prisma/client";
import { NotFoundError } from "~/server/errors";

/**
 * Makes sure the chat on the page exists for one of the caller's bots: a new chat is made on its first message, with
 * the page's id. An id that belongs to anyone else is a 404, never a way into their conversation.
 */
export const openWebThread = async (
  db: PrismaClient,
  input: { ownerId: string; botId: string; threadId: string },
) => {
  const bot = await db.bot.findFirst({
    where: { id: input.botId, ownerId: input.ownerId },
    select: { id: true },
  });
  if (bot === null) throw new NotFoundError("bot");
  const owner = async () =>
    (
      await db.thread.findUnique({
        where: { id: input.threadId },
        select: { botId: true },
      })
    )?.botId;
  const existing = await owner();
  if (existing === bot.id) return;
  if (existing !== undefined) throw new NotFoundError("conversation");
  await db.thread
    .create({ data: { id: input.threadId, botId: bot.id } })
    .catch(async (error: unknown) => {
      // Sent twice at once: the other request made it.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        (await owner()) === bot.id
      )
        return;
      throw error;
    });
};
