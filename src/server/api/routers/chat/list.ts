import { listChatsInput, listChatsOutput } from "./list.schema";
import { protectedProcedure } from "~/server/api/trpc";
import { chatTitle } from "~/server/chats/chat-title";

const chatsShown = 200;

/** The chats with one of the caller's bots, the latest first; a bot that is not theirs has none. */
export const list = protectedProcedure
  .input(listChatsInput)
  .output(listChatsOutput)
  .query(async ({ ctx, input }) => {
    const chats = await ctx.db.thread.findMany({
      where: { botId: input.botId, bot: { ownerId: ctx.session.user.id } },
      orderBy: [{ lastMessageAt: "desc" }, { id: "desc" }],
      take: chatsShown,
      select: {
        id: true,
        title: true,
        homeOfBotId: true,
        lastMessageAt: true,
        readAt: true,
        messages: {
          where: { role: "assistant" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
    return chats.map((chat) => ({
      id: chat.id,
      title: chatTitle(chat),
      isHome: chat.homeOfBotId !== null,
      unread: chat.messages.some(({ createdAt }) => createdAt > chat.readAt),
      lastMessageAt: chat.lastMessageAt,
    }));
  });
