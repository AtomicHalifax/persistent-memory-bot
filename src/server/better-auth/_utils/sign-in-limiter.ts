import "server-only";
import { errorCode } from "~/server/clients/_utils/error-code";
import { log } from "~/server/clients/log";
import type { RedisStore } from "~/server/clients/redis";

const outageRetrySeconds = 30;

/**
 * Better Auth's rate-limit storage, counted in Redis so every server shares one count; its own lives in one server's
 * memory, and Vercel runs many. With Redis down it refuses, so an outage never opens the door to password guessing.
 */
export const createSignInLimiter = (store: RedisStore) => ({
  consume: async (key: string, rule: { window: number; max: number }) => {
    const redisKey = `botstack:auth-limit:${key}`;
    try {
      const count = await store.incrementWithExpiry(
        redisKey,
        rule.window * 1000,
      );
      if (count <= rule.max) return { allowed: true, retryAfter: null };
      const remaining = await store.pTTL(redisKey);
      return {
        allowed: false,
        retryAfter: Math.max(1, Math.ceil(remaining / 1000)),
      };
    } catch (error) {
      log.warn("Sign-in refused because Redis failed", {
        errorCode: errorCode(error instanceof Error ? error : undefined),
      });
      return { allowed: false, retryAfter: outageRetrySeconds };
    }
  },
});
