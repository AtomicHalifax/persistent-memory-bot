import "server-only";
import type { UIMessage } from "ai";

const maxLength = 60;

/** A chat's title from its first message: one line, cut at a word. */
export const titleFromMessage = (message: UIMessage) => {
  const line = message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (line.length <= maxLength) return line === "" ? null : line;
  return `${line.slice(0, maxLength).replace(/\s+\S*$/, "")}…`;
};

/** What a chat is called in the list. */
export const chatTitle = (chat: {
  title: string | null;
  homeOfBotId: string | null;
}) => chat.title ?? (chat.homeOfBotId === null ? "New chat" : "Main chat");
