import { renameChatInput, renameChatOutput } from "./rename.schema";
import { protectedProcedure } from "~/server/api/trpc";
import { findOwnedThread } from "~/server/channels/_utils/find-owned-thread";

/** Renames one of the caller's chats. */
export const rename = protectedProcedure
  .input(renameChatInput)
  .output(renameChatOutput)
  .mutation(async ({ ctx, input }) => {
    const chat = await findOwnedThread(ctx.db, {
      ownerId: ctx.session.user.id,
      threadId: input.threadId,
    });
    await ctx.db.thread.update({
      where: { id: chat.id },
      data: { title: input.title },
    });
    return { ok: true } as const;
  });
