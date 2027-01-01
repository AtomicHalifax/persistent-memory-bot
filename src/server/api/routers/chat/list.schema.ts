import { z } from "zod";

export const listChatsInput = z.object({ botId: z.string().min(1).max(64) });

/** `isHome` marks the chat Slack, routines and app events write to; `unread`, one the bot wrote in since you last had it open. */
export const listChatsOutput = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    isHome: z.boolean(),
    unread: z.boolean(),
    lastMessageAt: z.date(),
  }),
);
