import { describe, expect, it } from "vitest";

import { createBotstackEnv } from "~/env";

const requiredEnv = {
  DATABASE_URL: "postgres://user:password@localhost:5432/botstack",
  REDIS_URL: "redis://localhost:6379",
  BETTER_AUTH_SECRET: "a-secret-of-at-least-32-characters-long",
  BETTER_AUTH_URL: "http://localhost:3000",
  COMPOSIO_API_KEY: "composio-key",
  AI_GATEWAY_API_KEY: "gateway-key",
};

describe("createBotstackEnv", () => {
  it("rejects a model id without a provider prefix", () => {
    expect(() =>
      createBotstackEnv({
        ...requiredEnv,
        BOTSTACK_DEFAULT_MODEL: "claude-opus",
      }),
    ).toThrowError(/BOTSTACK_DEFAULT_MODEL.*meta\/muse-ember/s);
  });

  it("rejects a database url that is not Postgres", () => {
    expect(() =>
      createBotstackEnv({
        ...requiredEnv,
        DATABASE_URL: "mysql://localhost/db",
      }),
    ).toThrowError(/DATABASE_URL must be a Postgres URL/);
  });

  it("rejects an https Redis URL, which is Upstash's REST endpoint", () => {
    expect(() =>
      createBotstackEnv({
        ...requiredEnv,
        REDIS_URL: "https://example.upstash.io",
      }),
    ).toThrowError(/REDIS_URL must be a redis:\/\/ or rediss:\/\/ URL/);
  });

  it("accepts a rediss URL", () => {
    expect(
      createBotstackEnv({
        ...requiredEnv,
        REDIS_URL: "rediss://default:pw@host:6379",
      }).REDIS_URL,
    ).toBe("rediss://default:pw@host:6379");
  });

  it.each([
    ["DATABASE_URL", "postgres://user:pw@db.example.com/app", /DATABASE_URL/],
    [
      "DATABASE_URL",
      "postgres://u:p@db.example.com/app?sslmode=disable",
      /DATABASE_URL/,
    ],
    ["REDIS_URL", "redis://default:pw@cache.example.com:6379", /REDIS_URL/],
    ["BETTER_AUTH_URL", "http://app.example.com", /BETTER_AUTH_URL/],
  ])("refuses an unencrypted %s on the internet", (name, value, message) => {
    expect(() =>
      createBotstackEnv({ ...requiredEnv, [name]: value }),
    ).toThrowError(message);
  });

  it("accepts encrypted connections on the internet, and keeps the database's certificate checked", () => {
    expect(
      createBotstackEnv({
        ...requiredEnv,
        DATABASE_URL: "postgres://u:p@db.example.com/app?sslmode=require",
        REDIS_URL: "rediss://default:pw@cache.example.com:6379",
        BETTER_AUTH_URL: "https://app.example.com",
      }).DATABASE_URL,
    ).toBe("postgres://u:p@db.example.com/app?sslmode=verify-full");
  });

  it("reads who may sign up, and nobody extra by default", () => {
    expect(createBotstackEnv(requiredEnv).ALLOWED_SIGNUP_EMAILS).toEqual([]);
    expect(
      createBotstackEnv({
        ...requiredEnv,
        ALLOWED_SIGNUP_EMAILS: "Ada@example.com, bo@example.com",
      }).ALLOWED_SIGNUP_EMAILS,
    ).toEqual(["ada@example.com", "bo@example.com"]);
  });

  it("defaults to a quick chat model and leaves temperature to it", () => {
    expect(createBotstackEnv(requiredEnv)).toMatchObject({
      BOTSTACK_DEFAULT_MODEL: "meta/muse-ember",
      BOTSTACK_REASONING: "low",
      BOTSTACK_TEMPERATURE: undefined,
    });
  });

  it("reads the temperature as a number from 0 to 2", () => {
    const withTemperature = (BOTSTACK_TEMPERATURE: string) =>
      createBotstackEnv({ ...requiredEnv, BOTSTACK_TEMPERATURE });
    expect(withTemperature("0.7").BOTSTACK_TEMPERATURE).toBe(0.7);
    expect(() => withTemperature("3")).toThrowError(
      /BOTSTACK_TEMPERATURE must be a number from 0 to 2/,
    );
  });
});

describe("createBotstackEnv in the browser", () => {
  it("loads without the server variables, which the browser never has", () => {
    expect(
      createBotstackEnv({ NODE_ENV: "production" }, { isServer: false })
        .NODE_ENV,
    ).toBe("production");
  });
});

describe("createBotstackEnv for the tRPC client's base URL", () => {
  it("defaults the port to 3000", () => {
    expect(createBotstackEnv(requiredEnv).PORT).toBe(3000);
  });

  it("rejects a port that is not a number", () => {
    expect(() =>
      createBotstackEnv({ ...requiredEnv, PORT: "http" }),
    ).toThrowError(/PORT must be a port number/);
  });

  it("rejects a VERCEL_URL with a scheme", () => {
    expect(() =>
      createBotstackEnv({ ...requiredEnv, VERCEL_URL: "https://x.vercel.app" }),
    ).toThrowError(/VERCEL_URL must be a bare host name/);
  });
});

describe("createBotstackEnv during next build", () => {
  it("refuses SKIP_ENV_VALIDATION, so a deploy never skips validation", () => {
    expect(() =>
      createBotstackEnv(
        {},
        { skipValidation: true, nextPhase: "phase-production-build" },
      ),
    ).toThrowError(/SKIP_ENV_VALIDATION is set during next build\. Unset it/);
  });

  it("allows SKIP_ENV_VALIDATION outside a production build", () => {
    expect(() => createBotstackEnv({}, { skipValidation: true })).not.toThrow();
  });

  it("validates normally during a production build", () => {
    expect(
      createBotstackEnv(requiredEnv, { nextPhase: "phase-production-build" })
        .DATABASE_URL,
    ).toBe(requiredEnv.DATABASE_URL);
  });

  it("accepts the Vercel OIDC token in place of the AI Gateway key", () => {
    const { AI_GATEWAY_API_KEY: _key, ...withoutKey } = requiredEnv;
    expect(
      createBotstackEnv({ ...withoutKey, VERCEL_OIDC_TOKEN: "x" })
        .AI_GATEWAY_API_KEY,
    ).toBeUndefined();
  });

  it("accepts a Vercel deployment, whose functions get the OIDC token per request", () => {
    const { AI_GATEWAY_API_KEY: _key, ...withoutKey } = requiredEnv;
    expect(
      createBotstackEnv({ ...withoutKey, VERCEL: "1" }).AI_GATEWAY_API_KEY,
    ).toBeUndefined();
  });

  it("requires the AI Gateway key when there is no OIDC token", () => {
    const { AI_GATEWAY_API_KEY: _key, ...withoutKey } = requiredEnv;
    expect(() => createBotstackEnv(withoutKey)).toThrowError(
      /AI_GATEWAY_API_KEY is required, for example the key from your Vercel AI Gateway/,
    );
  });
});
