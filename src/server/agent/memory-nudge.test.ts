import type { UIMessage } from "ai";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { runBotTurn } from "~/server/agent/run-bot-turn";
import { createAgentTest } from "~/server/testing/agent-test";

const agentTest = await createAgentTest();
const { db, botId, threadId, chat, setup, userMessage } = agentTest;

beforeEach(agentTest.seed);

afterAll(async () => {
  await agentTest.close();
});

/** The prompt of a turn that brings the chat to `count` messages from the person. */
const promptAt = async (count: number, history: UIMessage[] = []) => {
  await db.message.createMany({
    data: Array.from({ length: count - 1 }, (_, index) => ({
      id: `m${index}`,
      threadId,
      role: "user",
      parts: [{ type: "text", text: "Hello" }],
    })),
  });
  const { deps, model } = setup([{ text: "Hi" }]);
  const result = await runBotTurn(
    { botId, messages: [...history, userMessage("new", "Hey")], source: chat },
    deps,
  );
  await result.finished;
  return JSON.stringify(model.doStreamCalls[0]?.prompt);
};

const reminder = "Before you reply, check your recent messages";

describe("memoryNudge", () => {
  it("reminds the bot to save facts on every tenth message", async () => {
    expect(await promptAt(10)).toContain(reminder);
  });

  it("stays quiet in between", async () => {
    expect(await promptAt(9)).not.toContain(reminder);
  });

  it("stays quiet when the bot saved something recently", async () => {
    const saved: UIMessage = {
      id: "saved",
      role: "assistant",
      parts: [
        {
          type: "tool-memory",
          toolCallId: "call-0",
          state: "output-available",
          input: {},
          output: "ok",
        },
      ],
    };
    expect(
      await promptAt(10, [userMessage("old", "I moved"), saved]),
    ).not.toContain(reminder);
  });
});
