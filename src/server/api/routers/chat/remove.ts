import { removeChatInput, removeChatOutput } from "./remove.schema";
import { protectedProcedure } from "~/server/api/trpc";
import { removeChat } from "~/server/chats/remove-chat";

/** Deletes one of the caller's chats; what the bot saved to its memory files stays. */
export const remove = protectedProcedure
  .input(removeChatInput)
  .output(removeChatOutput)
  .mutation(async ({ ctx, input }) => {
    await removeChat(ctx.db, {
      threadId: input.threadId,
      ownerId: ctx.session.user.id,
      now: new Date(),
    });
    return { ok: true } as const;
  });
