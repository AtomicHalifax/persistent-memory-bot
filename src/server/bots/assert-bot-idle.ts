import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";
import { effectiveRunStatus } from "~/server/agent/effective-run-status";
import { BotBusyError } from "~/server/errors";

/** Refuses while the bot has a turn running, which would lose the chat it is writing to. */
export const assertBotIdle = async (
  db: PrismaClient,
  bot: { id: string; name: string },
  now: Date,
) => {
  const running = await db.run.findMany({
    where: { botId: bot.id, status: "running" },
    select: { status: true, startedAt: true },
  });
  if (running.some((run) => effectiveRunStatus(run, now) === "running"))
    throw new BotBusyError(bot.name);
};
