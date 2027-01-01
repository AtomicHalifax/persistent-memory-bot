import { markChatReadInput, markChatReadOutput } from "./mark-read.schema";
import { protectedProcedure } from "~/server/api/trpc";
import { markThreadRead } from "~/server/chats/mark-thread-read";

/** Marks everything in one of the caller's chats as read, as when a reply lands while it is open. */
export const markRead = protectedProcedure
  .input(markChatReadInput)
  .output(markChatReadOutput)
  .mutation(async ({ ctx, input }) => {
    await markThreadRead(ctx.db, {
      threadId: input.threadId,
      ownerId: ctx.session.user.id,
    });
    return { ok: true } as const;
  });
