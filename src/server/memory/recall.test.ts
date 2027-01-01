import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { runBotTurn } from "~/server/agent/run-bot-turn";
import { recallMoments } from "~/server/memory/recall";
import { createAgentTest } from "~/server/testing/agent-test";

const agentTest = await createAgentTest();
const { db, threadId, botId, chat, setup, userMessage } = agentTest;

const day = (number: number) => new Date(Date.UTC(2026, 10, number, 9));

const soonAfter = (number: number) => new Date(day(number).getTime() + 5_000);

const say = (id: string, role: "user" | "assistant", text: string, at: Date) =>
  db.message.create({
    data: {
      id,
      threadId,
      role,
      createdAt: at,
      parts: [
        { type: "text", text },
        { type: "tool-x", output: "zebra" },
      ],
    },
  });

/** Enough small talk to push everything before it out of the 50 messages a turn sends. */
const smallTalk = () =>
  db.message.createMany({
    data: Array.from({ length: 60 }, (_, index) => ({
      id: `talk-${index}`,
      threadId,
      role: index % 2 === 0 ? "user" : "assistant",
      createdAt: new Date(day(10).getTime() + index * 60_000),
      parts: [{ type: "text", text: `Small talk number ${index}` }],
    })),
  });

beforeEach(async () => {
  await agentTest.seed();
  await say("locker", "user", "My locker code word is Pineapple", day(1));
  await say("locker-reply", "assistant", "Noted.", soonAfter(1));
  await say("hotel", "user", "Which hotel should we book in Goa?", day(3));
  await say("hotel-reply", "assistant", "I booked the Taj.", soonAfter(3));
  await smallTalk();
});

afterAll(async () => {
  await agentTest.close();
});

const idsFor = async (query: string, more = {}) =>
  (await recallMoments(db, { botId, query, ...more }))
    .flat()
    .map(({ id }) => id);

describe("recallMoments", () => {
  it("finds an old message, in its own words and capitals, with what was said next", async () => {
    const [best] = await recallMoments(db, {
      botId,
      query: "What was my locker code word?",
    });
    expect(best).toMatchObject([
      { id: "locker", text: "My locker code word is Pineapple", at: day(1) },
      { id: "locker-reply" },
    ]);
  });

  it("brings the answer, which shares no words with the question", async () => {
    const [best] = await recallMoments(db, {
      botId,
      query: "which hotel did we pick in Goa",
    });
    expect(best).toMatchObject([
      { id: "hotel" },
      { id: "hotel-reply", text: "I booked the Taj." },
    ]);
  });

  it("copes with a typo", async () => {
    expect((await idsFor("lockr code"))[0]).toBe("locker");
  });

  it("prefers the newer of two equal matches", async () => {
    await say("new-locker", "user", "My locker code word is Mango", day(20));
    const [first, second] = await recallMoments(db, {
      botId,
      query: "locker code word",
    });
    expect([first?.[0]?.id, second?.[0]?.id]).toEqual(["new-locker", "locker"]);
  });

  it("finds messages by time alone", async () => {
    expect(
      (await idsFor("", { after: day(3), before: day(5) })).sort(),
    ).toEqual(["hotel", "hotel-reply"]);
  });

  it("returns nothing for common words, unknown words or tool output", async () => {
    expect(await idsFor("what did you do")).toEqual([]);
    expect(await idsFor("submarine")).toEqual([]);
    expect(await idsFor("zebra")).toEqual([]);
  });

  it("looks through every chat of the bot, and keeps each moment to one chat", async () => {
    await db.thread.create({ data: { id: "trip", botId } });
    await db.message.create({
      data: {
        id: "trip-fact",
        threadId: "trip",
        role: "user",
        // Said while the locker chat was going on.
        createdAt: new Date(day(1).getTime() + 1_000),
        parts: [{ type: "text", text: "My passport is in the blue drawer" }],
      },
    });
    const [moment] = await recallMoments(db, { botId, query: "passport" });
    expect(moment?.map(({ id }) => id)).toEqual(["trip-fact"]);
    expect((await idsFor("locker code"))[0]).toBe("locker");
  });

  it("never reads another bot's chats", async () => {
    await db.user.create({
      data: { id: "owner-2", name: "Sam", email: "sam@example.com" },
    });
    await db.bot.create({
      data: {
        id: "bot-2",
        ownerId: "owner-2",
        name: "Nemi",
        nameKey: "nemi",
        palette: "teal",
        shape: "star",
        threads: { create: { id: "thread-2" } },
      },
    });
    expect(await idsFor("locker", { botId: "bot-2" })).toEqual([]);
  });
});

describe("a turn that looks back", () => {
  const ask = async (text: string, turns: Parameters<typeof setup>[0]) => {
    const { deps, model } = setup(turns);
    const result = await runBotTurn(
      { botId, messages: [userMessage("ask", text)], source: chat },
      deps,
    );
    await result.finished;
    return model.doStreamCalls.map((call) => JSON.stringify(call.prompt));
  };

  it("puts the old message in front of the model on its first step", async () => {
    const [first] = await ask("What was my locker code word?", [
      { text: "Pineapple." },
    ]);
    expect(first).toContain("My locker code word is Pineapple");
  });

  it("adds nothing when nothing old is related", async () => {
    const [first] = await ask("Good morning", [{ text: "Morning." }]);
    expect(first).not.toContain("From earlier chats");
  });

  it("lets the model search for itself", async () => {
    const [, second] = await ask("Good morning", [
      { toolCall: { toolName: "recall_chat", input: '{"query":"hotel"}' } },
      { text: "The Taj." },
    ]);
    expect(second).toContain("I booked the Taj.");
  });

  it("stops knowing a forgotten message, which people still see", async () => {
    await ask("Good morning", [
      {
        toolCall: { toolName: "forget_messages", input: '{"ids":["locker"]}' },
      },
      { text: "Done." },
    ]);
    const [first] = await ask("What was my locker code word?", [
      { text: "I don't know." },
    ]);
    expect(first).not.toContain("Pineapple");
    expect(await db.message.count({ where: { id: "locker" } })).toBe(1);
  });
});
