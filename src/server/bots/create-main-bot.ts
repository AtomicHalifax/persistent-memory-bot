import "server-only";
import type { z } from "zod";
import type { PrismaClient } from "~/generated/prisma/client";
import type { createBotInput } from "~/server/api/routers/bots/create.schema";
import { botViewSelect } from "~/server/bots/bot-view-select";
import { OneBotPerAccountError } from "~/server/bots/errors";
import { writeFirstMessage } from "~/server/bots/first-message";
import { isMainBotViolation } from "~/server/bots/_utils/is-main-bot-violation";
import { toNameKey } from "~/server/bots/_utils/name-key";

/** Creates an account's one bot, which opens its chat with a first message. The index on main bots settles a race. */
export const createMainBot = async (
  db: PrismaClient,
  owner: { id: string; name: string },
  look: z.infer<typeof createBotInput>,
) => {
  if ((await db.bot.count({ where: { ownerId: owner.id } })) > 0)
    throw new OneBotPerAccountError();
  const bot = await db.bot
    .create({
      data: {
        ownerId: owner.id,
        isMain: true,
        name: look.name,
        nameKey: toNameKey(look.name),
        palette: look.palette,
        shape: look.shape,
      },
      select: botViewSelect,
    })
    .catch((error: Error) => {
      throw isMainBotViolation(error) ? new OneBotPerAccountError() : error;
    });
  await writeFirstMessage(db, {
    botId: bot.id,
    botName: look.name,
    ownerName: owner.name,
  });
  return bot;
};
