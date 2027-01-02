import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createTestCaller } from "~/server/testing/test-caller";
import { createWebChatTest } from "~/server/testing/web-chat-test";

const { db, seed, close, ownerId, threadId } = await createWebChatTest();
const caller = createTestCaller({ db, userId: ownerId });

beforeEach(seed);
afterAll(close);

const titleOf = async (id: string) =>
  (await db.thread.findUniqueOrThrow({ where: { id } })).title;

describe("chat.rename", () => {
  it("renames your chat", async () => {
    await caller.chat.rename({ threadId, title: " Goa " });
    expect(await titleOf(threadId)).toBe("Goa");
  });

  it("refuses an empty name and someone else's chat", async () => {
    await expect(
      caller.chat.rename({ threadId, title: " " }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      caller.chat.rename({ threadId, title: "a\u0000b" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      caller.chat.rename({ threadId: "thread-2", title: "Mine" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await titleOf("thread-2")).toBeNull();
  });
});
