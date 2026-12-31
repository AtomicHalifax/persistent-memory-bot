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
