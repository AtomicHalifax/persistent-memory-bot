import "server-only";
import type { UIMessage } from "ai";
import type { PrismaClient } from "~/generated/prisma/client";
import { modelInputMessageLimit } from "~/server/agent/model-input";
import { log } from "~/server/clients/log";
import { recallMessages } from "~/server/memory/recall";
import { recalledPrompt } from "~/server/memory/recall-tools";

/** Looks up older messages related to the new one before the model runs, so most answers need no extra model step. Best effort: a failed lookup never stops a reply. */
export const recallForTurn = async (
  db: PrismaClient,
  { threadId, messages }: { threadId: string; messages: UIMessage[] },
) => {
  const newest = messages.at(-1);
  if (newest?.role !== "user") return undefined;
  const query = newest.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join(" ");
  try {
    return recalledPrompt(
      await recallMessages(db, {
        threadId,
        query,
        // The model already sees these.
        excludeIds: messages
          .slice(-modelInputMessageLimit)
          .map((message) => message.id),
        minShare: 1 / 3,
      }),
    );
  } catch (error) {
    log.warn("Looking back in the chat failed", {
      threadId,
      errorName: error instanceof Error ? error.name : "NonErrorFailure",
    });
    return undefined;
  }
};
