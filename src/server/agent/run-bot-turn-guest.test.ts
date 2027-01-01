import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { runBotTurn } from "~/server/agent/run-bot-turn";
import { RateLimitedError } from "~/server/errors";
import { createAgentTest } from "~/server/testing/agent-test";

const { db, botId, ownerId, chat, setup, seed, close, userMessage } =
  await createAgentTest();

beforeEach(async () => {
  await seed();
  await db.user.update({ where: { id: ownerId }, data: { isAnonymous: true } });
});
afterAll(close);

const say = { botId, messages: [userMessage("u1", "Hi")], source: chat };

describe("a guest's turn", () => {
  it("has memory but no apps, routines or triggers, and never opens Composio", async () => {
    const composioTools = vi.fn(async () => ({}));
    const { deps, model } = setup([{ text: "Hello" }], { composioTools });
    await (
      await runBotTurn(say, deps)
    ).finished;
    expect(composioTools).not.toHaveBeenCalled();
    const tools = (model.doStreamCalls[0]?.tools ?? []).map(({ name }) => name);
    expect(tools).toContain("recall_chat");
    expect(tools).not.toContain("create_routine");
    expect(tools).not.toContain("subscribe_trigger");
  });

  it("counts against the guest and against all guests together", async () => {
    const { deps, model } = setup([{ text: "never" }], {
      enforceRateLimit: async (policy, key) => {
        if (policy === "guest-message-all" && key === "everyone")
          throw new RateLimitedError(new Date(Date.now() + 1000));
      },
    });
    await expect(runBotTurn(say, deps)).rejects.toThrow(RateLimitedError);
    expect(model.doStreamCalls).toHaveLength(0);
  });
});
