import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { persistMessages } from "~/server/agent/persist-messages";
import { createTestCaller } from "~/server/testing/test-caller";
import { createTestDb } from "~/server/testing/test-db";

const testDatabase = await createTestDb();
const { db } = testDatabase;
const caller = createTestCaller({ db, userId: "owner-1" });

beforeEach(async () => {
  await testDatabase.reset();
  for (const id of ["owner-1", "owner-2"])
    await db.user.create({
      data: { id, name: id, email: `${id}@example.com` },
    });
});

afterAll(async () => {
  await testDatabase.close();
});

const pip = { name: "Pip", palette: "teal", shape: "bull" } as const;

describe("chat.list", () => {
  it("lists the latest chat first, named after its first message", async () => {
    const bot = await caller.bots.create(pip);
    await db.thread.create({ data: { id: "goa", botId: bot.id } });
    for (const [id, text] of [
      ["m1", "Plan my Goa trip"],
      ["m2", "Make it five days"],
    ] as const)
      await persistMessages(db, {
        threadId: "goa",
        channel: null,
        speakerBotId: bot.id,
        messages: [{ id, role: "user", parts: [{ type: "text", text }] }],
      });

    expect(await caller.chat.list({ botId: bot.id })).toMatchObject([
      { id: "goa", title: "Plan my Goa trip", isHome: false, unread: false },
      { title: "Main chat", isHome: true },
    ]);
  });

  it("lists nothing for someone else's bot", async () => {
    const theirs = await createTestCaller({
      db,
      userId: "owner-2",
    }).bots.create(pip);
    expect(await caller.chat.list({ botId: theirs.id })).toEqual([]);
  });
});
