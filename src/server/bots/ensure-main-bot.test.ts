import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ensureMainBot } from "~/server/bots/ensure-main-bot";
import { createTestDb } from "~/server/testing/test-db";

const testDatabase = await createTestDb();
const { db } = testDatabase;
const owner = { id: "owner-1", name: "Riley" };

beforeEach(async () => {
  await testDatabase.reset();
  await db.user.create({ data: { ...owner, email: "riley@example.com" } });
});

afterAll(async () => {
  await testDatabase.close();
});

describe("ensureMainBot", () => {
  it("makes Nemi on the first visit and returns the same bot after that", async () => {
    const first = await ensureMainBot(db, owner);
    const second = await ensureMainBot(db, owner);
    expect(second.id).toBe(first.id);
    expect(await db.bot.findMany()).toMatchObject([
      { name: "Nemi", palette: "teal", shape: "star", isMain: true },
    ]);
  });
});
