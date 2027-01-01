import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { proxy } from "~/proxy";

const env = vi.hoisted(() => ({
  NODE_ENV: "production",
  VERCEL_ENV: "production",
  BETTER_AUTH_URL: "https://nemi.example.com",
}));
vi.mock("~/env", () => ({ env }));

beforeEach(() => {
  env.VERCEL_ENV = "production";
});

const visit = (url: string) => proxy(new NextRequest(url));

describe("proxy", () => {
  it("names the scripts a page may run, differently each time", () => {
    const policies = [1, 2].map(() =>
      visit("https://nemi.example.com/").headers.get("content-security-policy"),
    );
    expect(policies[0]).toMatch(/script-src 'self' 'nonce-[^']+'/);
    expect(policies[0]).not.toMatch(/script-src[^;]*unsafe/);
    expect(policies[0]).not.toBe(policies[1]);
  });

  it("sends a visit to another address of the site to its own, same page", () => {
    const response = visit("https://old.example.com/bots/1?chat=a");
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(
      "https://nemi.example.com/bots/1?chat=a",
    );
  });

  it("never leaves its own address for a path that looks like a host", () => {
    expect(
      visit("https://old.example.com//evil.example.com").headers.get(
        "location",
      ),
    ).toMatch(/^https:\/\/nemi\.example\.com\//);
  });

  it("leaves previews where they are", () => {
    env.VERCEL_ENV = "preview";
    expect(visit("https://preview.example.com/").status).toBe(200);
  });
});
