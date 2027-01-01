import { describe, expect, it, vi } from "vitest";

import { createSignInLimiter } from "~/server/better-auth/_utils/sign-in-limiter";
import { createFakeRedis } from "~/server/testing/fake-redis";

const rule = { window: 60, max: 2 };

describe("createSignInLimiter", () => {
  it("refuses past the limit, says when to retry, and opens again after the window", async () => {
    const { store, clock } = createFakeRedis();
    const limiter = createSignInLimiter(store);
    await limiter.consume("ip", rule);
    expect(await limiter.consume("ip", rule)).toMatchObject({ allowed: true });
    clock.now += 10_000;
    expect(await limiter.consume("ip", rule)).toEqual({
      allowed: false,
      retryAfter: 50,
    });
    expect(await limiter.consume("other", rule)).toMatchObject({
      allowed: true,
    });
    clock.now += 50_000;
    expect(await limiter.consume("ip", rule)).toMatchObject({ allowed: true });
  });

  it("refuses while Redis is down", async () => {
    const { store } = createFakeRedis();
    vi.spyOn(store, "incrementWithExpiry").mockRejectedValue(new Error("down"));
    expect(await createSignInLimiter(store).consume("ip", rule)).toEqual({
      allowed: false,
      retryAfter: 30,
    });
  });
});
