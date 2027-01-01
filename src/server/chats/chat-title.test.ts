import { describe, expect, it } from "vitest";

import { titleFromMessage } from "~/server/chats/chat-title";

const titleOf = (text: string) =>
  titleFromMessage({ id: "1", role: "user", parts: [{ type: "text", text }] });

describe("titleFromMessage", () => {
  it("keeps a short message, on one line", () => {
    expect(titleOf("Plan my\n Goa trip ")).toBe("Plan my Goa trip");
  });

  it("cuts a long one at a word", () => {
    expect(titleOf("word ".repeat(30))).toBe(`${"word ".repeat(12).trim()}…`);
  });

  it("has none for an empty message", () => {
    expect(titleOf(" ")).toBeNull();
  });
});
