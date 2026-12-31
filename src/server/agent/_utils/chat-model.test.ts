import { generateText, tool } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

import { chatModel } from "./chat-model";

const googleReply = {
  candidates: [
    {
      content: { role: "model", parts: [{ text: "Hello!" }] },
      finishReason: "STOP",
    },
  ],
};

describe("chatModel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calls Google directly with the Google key, the bare model name and the tools", async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(Response.json(googleReply)),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { text } = await generateText({
      model: chatModel({
        modelId: "google/gemini-3.5-flash-lite",
        googleKey: "google-key",
      }),
      reasoning: "low",
      prompt: "hi",
      tools: {
        recall_chat: tool({
          description: "Search the chat",
          inputSchema: z.object({ query: z.string() }),
        }),
      },
    });

    expect(text).toBe("Hello!");
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("google-key");
    expect(init?.body).toContain("recall_chat");
  });

  it.each([
    { reasoning: "low", thinkingLevel: "minimal" },
    { reasoning: "high", thinkingLevel: "high" },
  ] as const)(
    "asks Gemma for $thinkingLevel thinking at $reasoning and keeps the temperature",
    async ({ reasoning, thinkingLevel }) => {
      const fetchMock = vi.fn<typeof fetch>(() =>
        Promise.resolve(Response.json(googleReply)),
      );
      vi.stubGlobal("fetch", fetchMock);
      await generateText({
        model: chatModel({
          modelId: "google/gemma-4-31b-it",
          googleKey: "google-key",
        }),
        reasoning,
        temperature: 0.9,
        prompt: "hi",
      });
      const body: unknown = JSON.parse(
        z.string().parse(fetchMock.mock.calls[0]?.[1]?.body),
      );
      expect(body).toMatchObject({
        generationConfig: {
          temperature: 0.9,
          thinkingConfig: { thinkingLevel },
        },
      });
      expect(JSON.stringify(body)).not.toContain("thinkingBudget");
    },
  );

  it.each([
    {
      modelId: "qwen/qwen4-35b-a3b",
      reasoning: "low",
      thinking: { enable_thinking: false },
    },
    {
      modelId: "qwen/qwen4-35b-a3b",
      reasoning: "high",
      thinking: { enable_thinking: true },
    },
    {
      modelId: "thinkingmachines/inkling-2-small",
      reasoning: "low",
      thinking: undefined,
    },
  ] as const)(
    "calls NVIDIA for $modelId at $reasoning reasoning",
    async ({ modelId, reasoning, thinking }) => {
      const fetchMock = vi.fn<typeof fetch>(() =>
        Promise.resolve(
          Response.json({
            choices: [
              {
                index: 0,
                message: { role: "assistant", content: "Hello!" },
                finish_reason: "stop",
              },
            ],
          }),
        ),
      );
      vi.stubGlobal("fetch", fetchMock);
      const { text } = await generateText({
        model: chatModel({ modelId, nvidiaKey: "nvidia-key" }),
        reasoning,
        temperature: 0.9,
        prompt: "hi",
      });

      expect(text).toBe("Hello!");
      const [url, init] = fetchMock.mock.calls[0] ?? [];
      expect(url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
      expect(new Headers(init?.headers).get("authorization")).toBe(
        "Bearer nvidia-key",
      );
      const body = z
        .record(z.string(), z.unknown())
        .parse(JSON.parse(z.string().parse(init?.body)));
      expect(body).toMatchObject({ model: modelId, temperature: 0.9 });
      expect(body.chat_template_kwargs).toEqual(thinking);
      expect(body).not.toHaveProperty("reasoning_effort");
    },
  );

  it.each([
    { name: "no Google key", modelId: "google/gemini-3.5-flash-lite" },
    {
      name: "another maker's model",
      modelId: "meta/muse-ember",
      googleKey: "google-key",
    },
  ])("uses AI Gateway with $name", ({ modelId, googleKey }) => {
    expect(chatModel({ modelId, googleKey, gatewayKey: "k" })).toMatchObject({
      provider: "gateway",
      modelId,
    });
  });
});
