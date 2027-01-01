import "server-only";
import type { UIMessage } from "ai";
import type { PrismaClient } from "~/generated/prisma/client";

const every = 10;
const savingTools = new Set(["tool-memory", "tool-update_user_profile"]);

/**
 * Every tenth message, a line asking the bot to save what it learned, unless it just did. Models forget to save facts
 * on their own; Hermes reminds itself the same way.
 */
export const memoryNudge = async (
  db: PrismaClient,
  { botId, messages }: { botId: string; messages: UIMessage[] },
) => {
  const sent = await db.message.count({
    where: { thread: { botId }, role: "user" },
  });
  if (sent === 0 || sent % every !== 0) return undefined;
  const savedRecently = messages
    .slice(-2 * every)
    .some(({ parts }) => parts.some(({ type }) => savingTools.has(type)));
  return savedRecently
    ? undefined
    : "Before you reply, check your recent messages: if your owner told you lasting facts about themselves, their plans or their preferences that are not in your files yet, save them now, and fix any that changed. Don't mention this check.";
};
