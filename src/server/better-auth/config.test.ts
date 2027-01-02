import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { auth } from "~/server/better-auth/config";

const testDatabase = await vi.hoisted(async () => {
  const { createTestDb } = await import("~/server/testing/test-db");
  return createTestDb();
});

const allowed = vi.hoisted((): string[] => []);
const guests = vi.hoisted(() => ({ access: "on" }));
vi.mock("~/env", () => ({
  env: {
    NODE_ENV: "test",
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "a-secret-of-at-least-32-characters-long",
    ALLOWED_SIGNUP_EMAILS: allowed,
    get GUEST_ACCESS() {
      return guests.access;
    },
  },
}));
vi.mock("~/server/db", () => ({ db: testDatabase.db }));
const limits = await vi.hoisted(async () => {
  const { createFakeRedis } = await import("~/server/testing/fake-redis");
  return createFakeRedis();
});
vi.mock("~/server/clients/redis", () => ({ redis: limits.store }));

afterEach(async () => {
  allowed.length = 0;
  guests.access = "on";
  // Past every limit's window, so each test starts with a clean count.
  limits.clock.now += 60 * 60 * 1000;
  await testDatabase.reset();
});

afterAll(async () => {
  await testDatabase.close();
});

const postAuth = (path: string, body: Record<string, string>) =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

const ada = {
  name: "Ada",
  email: "ada@example.com",
  password: "a-long-enough-password",
};

describe("auth", () => {
  it("signs up with email and password and signs the new user in", async () => {
    const response = await postAuth("sign-up/email", ada);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      token: expect.any(String),
      user: { name: "Ada", email: "ada@example.com" },
    });
    expect(response.headers.get("set-cookie")).toContain("session_token");
  });

  it("signs in with the password chosen at sign-up", async () => {
    await postAuth("sign-up/email", ada);

    const response = await postAuth("sign-in/email", {
      email: ada.email,
      password: ada.password,
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      user: { email: "ada@example.com" },
    });
  });

  it("refuses a wrong password", async () => {
    await postAuth("sign-up/email", ada);

    const response = await postAuth("sign-in/email", {
      email: ada.email,
      password: "not-the-password",
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "INVALID_EMAIL_OR_PASSWORD",
    });
  });

  it("stops guessing at one account, from any address, and opens again later", async () => {
    await postAuth("sign-up/email", ada);
    const guess = { email: ada.email, password: "not-the-password" };
    for (const _try of Array.from({ length: 10 }))
      expect((await postAuth("sign-in/email", guess)).status).toBe(401);

    const right = { email: "ADA@example.com", password: ada.password };
    expect((await postAuth("sign-in/email", right)).status).toBe(429);

    limits.clock.now += 15 * 60 * 1000;
    expect((await postAuth("sign-in/email", right)).status).toBe(200);
  });

  it("closes sign-up after the first account", async () => {
    await postAuth("sign-up/email", ada);

    const response = await postAuth("sign-up/email", {
      ...ada,
      email: "bo@example.com",
    });

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      code: "SIGN_UP_CLOSED",
    });
  });

  it("lets an invited email sign up, however it is written", async () => {
    await postAuth("sign-up/email", ada);
    allowed.push("bo@example.com");

    const response = await postAuth("sign-up/email", {
      ...ada,
      email: "Bo@Example.com",
    });

    expect(response.status).toBe(200);
  });

  it("refuses a second account with the same email", async () => {
    allowed.push("*");
    await postAuth("sign-up/email", ada);

    const response = await postAuth("sign-up/email", ada);

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    });
  });

  it("refuses a password shorter than 12 characters", async () => {
    const response = await postAuth("sign-up/email", {
      ...ada,
      password: "short",
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "PASSWORD_TOO_SHORT",
    });
  });

  it("lets a guest in with no details, and gives each their own account", async () => {
    await postAuth("sign-in/anonymous", {});
    const response = await postAuth("sign-in/anonymous", {});

    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(
      await testDatabase.db.user.count({ where: { isAnonymous: true } }),
    ).toBe(2);
  });

  it("refuses guests when guest access is off", async () => {
    guests.access = "off";
    const response = await postAuth("sign-in/anonymous", {});
    expect(response.status).toBe(403);
    expect(await testDatabase.db.user.count()).toBe(0);
  });

  it("deletes the guest when they sign in to an account", async () => {
    await postAuth("sign-up/email", ada);
    const guest = await postAuth("sign-in/anonymous", {});
    const cookie = guest.headers
      .getSetCookie()
      .map((line) => line.split(";")[0])
      .join("; ");

    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          cookie,
        },
        body: JSON.stringify({ email: ada.email, password: ada.password }),
      }),
    );

    expect(response.status).toBe(200);
    expect(await testDatabase.db.user.findMany()).toMatchObject([
      { email: ada.email },
    ]);
  });
});
