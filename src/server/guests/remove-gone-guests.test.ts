import { afterAll, beforeEach, expect, it } from "vitest";
import { createMainBot } from "~/server/bots/create-main-bot";
import { removeGoneGuests } from "~/server/guests/remove-gone-guests";
import { createTestDb } from "~/server/testing/test-db";

const testDatabase = await createTestDb();
const { db } = testDatabase;
const now = new Date("2027-01-10T00:00:00Z");
const daysFromNow = (days: number) =>
  new Date(now.getTime() + days * 86_400_000);

const person = async (
  id: string,
  options: { isAnonymous: boolean; sessionEnds: Date },
) => {
  await db.user.create({
    data: {
      id,
      name: id,
      email: `${id}@example.com`,
      isAnonymous: options.isAnonymous,
      createdAt: daysFromNow(-9),
      sessions: {
        create: { id, token: id, expiresAt: options.sessionEnds },
      },
    },
  });
  const bot = await createMainBot(
    db,
    { id, name: id },
    { name: "Nemi", palette: "teal", shape: "star" },
  );
  await db.bettermemoryFile.createMany({
    data: [`users/${bot.id}/SOUL.md`, `groups/${id}/USER.md`].map((path) => ({
      path,
      text: "x",
      etag: "1",
    })),
  });
};

beforeEach(testDatabase.reset);
afterAll(testDatabase.close);

it("deletes a guest whose visit ran out, with all their data, and nobody else", async () => {
  await person("gone", { isAnonymous: true, sessionEnds: daysFromNow(-2) });
  await person("here", { isAnonymous: true, sessionEnds: daysFromNow(2) });
  await person("owner", { isAnonymous: false, sessionEnds: daysFromNow(-2) });

  await removeGoneGuests(db, now);

  const users = await db.user.findMany({ orderBy: { id: "asc" } });
  expect(users.map(({ id }) => id)).toEqual(["here", "owner"]);
  expect(await db.bot.count()).toBe(2);
  expect(await db.message.count()).toBe(2);
  const files = await db.bettermemoryFile.findMany();
  expect(files).toHaveLength(4);
  expect(files.some(({ path }) => path.startsWith("groups/gone/"))).toBe(false);
});
