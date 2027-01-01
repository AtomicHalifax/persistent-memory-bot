import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { homeChatId } from "~/server/chats/home-chat";
import { createTestCaller } from "~/server/testing/test-caller";
import { createWebChatTest } from "~/server/testing/web-chat-test";

const { db, seed, close, ownerId, botId, threadId } = await createWebChatTest();
const caller = createTestCaller({ db, userId: ownerId });

beforeEach(seed);
afterAll(close);

describe("chat.remove", () => {
  it("deletes your chat with its messages, and leaves the others", async () => {
    await db.thread.create({ data: { id: "other", botId } });
    await db.message.create({
      data: { id: "m1", threadId, role: "user", parts: [] },
    });
    await caller.chat.remove({ threadId });
    expect(await db.message.count()).toBe(0);
    expect(await caller.chat.list({ botId })).toMatchObject([{ id: "other" }]);
  });

  it("refuses while the bot is working", async () => {
    await db.run.create({
      data: { botId, source: "chat", status: "running" },
    });
    await expect(caller.chat.remove({ threadId })).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("refuses someone else's chat", async () => {
    await expect(
      caller.chat.remove({ threadId: "thread-2" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await db.thread.count({ where: { id: "thread-2" } })).toBe(1);
  });

  it("makes a deleted home chat again when something needs it", async () => {
    const first = await homeChatId(db, botId);
    await caller.chat.remove({ threadId: first });
    const second = await homeChatId(db, botId);
    expect(second).not.toBe(first);
    expect(await homeChatId(db, botId)).toBe(second);
  });
});
