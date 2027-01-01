import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const defaultModel = "meta/muse-ember";
const gatewayKeyMessage =
  "AI_GATEWAY_API_KEY is required, for example the key from your Vercel AI Gateway";

/**
 * Whether a connection never leaves this machine or its private network: localhost, or a bare name like a Docker host.
 *
 * @param {URL} url
 */
const isPrivateHost = (url) =>
  url.hostname === "127.0.0.1" || !url.hostname.includes(".");

/**
 * Anywhere else the connection must be encrypted, so nothing on the way can read or change it.
 *
 * @param {(url: URL) => boolean} isEncrypted
 */
const encryptedOrPrivate = (isEncrypted) => (/** @type {string} */ value) => {
  const url = new URL(value);
  return isPrivateHost(url) || isEncrypted(url);
};

const encryptedPostgresModes = ["require", "verify-ca", "verify-full"];

const serverSchema = {
  DATABASE_URL: z
    .url({
      protocol: /^postgres(ql)?$/,
      error:
        "DATABASE_URL must be a Postgres URL, for example postgres://user:password@localhost:5432/botstack",
    })
    .refine(
      encryptedOrPrivate((url) =>
        encryptedPostgresModes.includes(url.searchParams.get("sslmode") ?? ""),
      ),
      {
        error:
          "DATABASE_URL must use an encrypted connection: add ?sslmode=verify-full to it",
      },
    )
    // pg checks the server's certificate for "require" today and plans to stop; naming verify-full keeps that check.
    .transform((url) =>
      url.replace(/([?&]sslmode=)(require|verify-ca)\b/, "$1verify-full"),
    ),
  REDIS_URL: z
    .url({
      protocol: /^rediss?$/,
      error:
        "REDIS_URL must be a redis:// or rediss:// URL (Upstash: use the TCP URL, not the REST https:// URL), for example rediss://default:password@host:6379",
    })
    .refine(
      encryptedOrPrivate((url) => url.protocol === "rediss:"),
      {
        error:
          "REDIS_URL must use an encrypted connection: start it with rediss://",
      },
    ),
  BETTER_AUTH_SECRET: z
    .string({
      error:
        "BETTER_AUTH_SECRET is required, for example the output of `openssl rand -base64 32`",
    })
    .min(32, {
      error:
        "BETTER_AUTH_SECRET must be at least 32 characters, for example the output of `openssl rand -base64 32`",
    }),
  BETTER_AUTH_URL: z
    .url({
      error:
        "BETTER_AUTH_URL must be the app's public URL, for example http://localhost:3000",
    })
    .refine(
      encryptedOrPrivate((url) => url.protocol === "https:"),
      {
        error:
          "BETTER_AUTH_URL must start with https:// outside your own machine",
      },
    ),
  // Who may create an account, as emails separated by commas; * lets anyone. Unset, only the first account can be made.
  ALLOWED_SIGNUP_EMAILS: z
    .string()
    .default("")
    .transform((list) =>
      list
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email !== ""),
    ),
  // "on" lets anyone chat without an account, each in a private chat of their own.
  GUEST_ACCESS: z
    .enum(["on", "off"], { error: "GUEST_ACCESS must be on or off" })
    .default("off"),
  COMPOSIO_API_KEY: z
    .string({
      error:
        "COMPOSIO_API_KEY is required, for example the key from your Composio dashboard",
    })
    .min(1, {
      error:
        "COMPOSIO_API_KEY is required, for example the key from your Composio dashboard",
    }),
  // Required unless on Vercel or VERCEL_OIDC_TOKEN is set, checked in createFinalSchema.
  AI_GATEWAY_API_KEY: z
    .string()
    .min(1, { error: gatewayKeyMessage })
    .optional(),
  // Optional: sends google/ models straight to Google (AI Studio key) instead of through AI Gateway.
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
  // Optional: sends every other model to NVIDIA (build.nvidia.com key) instead of through AI Gateway.
  NVIDIA_API_KEY: z.string().min(1).optional(),
  VERCEL_OIDC_TOKEN: z.string().min(1).optional(),
  // Vercel sets VERCEL=1 at build and run time; functions get the OIDC token per request, not in process.env.
  VERCEL: z.string().optional(),
  VERCEL_ENV: z.string().optional(),
  BOTSTACK_DEFAULT_MODEL: z
    .string()
    .regex(/^[a-z0-9-]+\/[a-z0-9.-]+$/, {
      error: `BOTSTACK_DEFAULT_MODEL must be a provider-prefixed model id, for example ${defaultModel}`,
    })
    .default(defaultModel),
  // Muse Ember thinks at "max" when this is left out, which is far too slow for chat.
  BOTSTACK_REASONING: z
    .enum(["none", "minimal", "low", "medium", "high", "xhigh"], {
      error:
        "BOTSTACK_REASONING must be none, minimal, low, medium, high or xhigh",
    })
    .default("low"),
  // Unset keeps the model's own default. Lower is steadier, higher is looser.
  BOTSTACK_TEMPERATURE: z.coerce
    .number({ error: "BOTSTACK_TEMPERATURE must be a number from 0 to 2" })
    .min(0, { error: "BOTSTACK_TEMPERATURE must be a number from 0 to 2" })
    .max(2, { error: "BOTSTACK_TEMPERATURE must be a number from 0 to 2" })
    .optional(),
  VERCEL_URL: z
    .string()
    .regex(/^[^/:]+$/, {
      error:
        "VERCEL_URL must be a bare host name, as Vercel sets it, for example botstack.vercel.app",
    })
    .optional(),
  PHOTON_PROJECT_ID: z.string().min(1).optional(),
  PHOTON_API_KEY: z.string().min(1).optional(),
  PHOTON_WEBHOOK_SECRET: z.string().min(1).optional(),
  COMPOSIO_WEBHOOK_SECRET: z.string().min(1).optional(),
  PORT: z.coerce
    .number({ error: "PORT must be a port number, for example 3000" })
    .int({ error: "PORT must be a port number, for example 3000" })
    .default(3000),
};

// Read in the browser too: the tRPC client logs every call in development.
const sharedSchema = {
  NODE_ENV: z
    .enum(["development", "test", "production"], {
      error: "NODE_ENV must be development, test or production",
    })
    .default("development"),
};

/** @typedef {{ [Key in keyof typeof serverSchema | keyof typeof sharedSchema]?: string | undefined }} RuntimeEnv */

/**
 * @param {RuntimeEnv} runtimeEnv
 * @param {{ skipValidation?: boolean, nextPhase?: string, isServer?: boolean }} [options]
 */
export function createBotstackEnv(runtimeEnv, options = {}) {
  const { skipValidation = false, nextPhase, isServer } = options;
  // CI may skip validation for lint and tests, but a build that skips it would deploy unchecked.
  if (skipValidation && nextPhase === "phase-production-build") {
    throw new Error(
      "SKIP_ENV_VALIDATION is set during next build. Unset it, so a deployed app never runs without validated environment variables.",
    );
  }
  return createEnv({
    server: serverSchema,
    shared: sharedSchema,
    client: {},
    runtimeEnv: {
      DATABASE_URL: runtimeEnv.DATABASE_URL,
      REDIS_URL: runtimeEnv.REDIS_URL,
      BETTER_AUTH_SECRET: runtimeEnv.BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: runtimeEnv.BETTER_AUTH_URL,
      GUEST_ACCESS: runtimeEnv.GUEST_ACCESS,
      ALLOWED_SIGNUP_EMAILS: runtimeEnv.ALLOWED_SIGNUP_EMAILS,
      COMPOSIO_API_KEY: runtimeEnv.COMPOSIO_API_KEY,
      AI_GATEWAY_API_KEY: runtimeEnv.AI_GATEWAY_API_KEY,
      GOOGLE_GENERATIVE_AI_API_KEY: runtimeEnv.GOOGLE_GENERATIVE_AI_API_KEY,
      NVIDIA_API_KEY: runtimeEnv.NVIDIA_API_KEY,
      VERCEL_OIDC_TOKEN: runtimeEnv.VERCEL_OIDC_TOKEN,
      VERCEL: runtimeEnv.VERCEL,
      VERCEL_ENV: runtimeEnv.VERCEL_ENV,
      BOTSTACK_DEFAULT_MODEL: runtimeEnv.BOTSTACK_DEFAULT_MODEL,
      BOTSTACK_REASONING: runtimeEnv.BOTSTACK_REASONING,
      BOTSTACK_TEMPERATURE: runtimeEnv.BOTSTACK_TEMPERATURE,
      VERCEL_URL: runtimeEnv.VERCEL_URL,
      PHOTON_PROJECT_ID: runtimeEnv.PHOTON_PROJECT_ID,
      PHOTON_API_KEY: runtimeEnv.PHOTON_API_KEY,
      PHOTON_WEBHOOK_SECRET: runtimeEnv.PHOTON_WEBHOOK_SECRET,
      COMPOSIO_WEBHOOK_SECRET: runtimeEnv.COMPOSIO_WEBHOOK_SECRET,
      PORT: runtimeEnv.PORT,
      NODE_ENV: runtimeEnv.NODE_ENV,
    },
    skipValidation,
    isServer,
    // In the browser `shape` holds only shared variables, so the gateway check would always fail there.
    createFinalSchema: (shape) =>
      z
        .object(shape)
        .refine(
          (values) =>
            !("AI_GATEWAY_API_KEY" in shape) ||
            Boolean(values.AI_GATEWAY_API_KEY) ||
            Boolean(values.VERCEL_OIDC_TOKEN) ||
            values.VERCEL === "1",
          { error: gatewayKeyMessage, path: ["AI_GATEWAY_API_KEY"] },
        ),
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      const problems = issues.map((issue) => issue.message).join("\n");
      throw new Error(`Invalid environment variables:\n${problems}`);
    },
  });
}

// Next inlines only literal process.env.X reads, so the keys are spelled out.
export const env = createBotstackEnv(
  {
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    GUEST_ACCESS: process.env.GUEST_ACCESS,
    ALLOWED_SIGNUP_EMAILS: process.env.ALLOWED_SIGNUP_EMAILS,
    COMPOSIO_API_KEY: process.env.COMPOSIO_API_KEY,
    AI_GATEWAY_API_KEY: process.env.AI_GATEWAY_API_KEY,
    GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    NVIDIA_API_KEY: process.env.NVIDIA_API_KEY,
    VERCEL_OIDC_TOKEN: process.env.VERCEL_OIDC_TOKEN,
    VERCEL: process.env.VERCEL,
    VERCEL_ENV: process.env.VERCEL_ENV,
    BOTSTACK_DEFAULT_MODEL: process.env.BOTSTACK_DEFAULT_MODEL,
    BOTSTACK_REASONING: process.env.BOTSTACK_REASONING,
    BOTSTACK_TEMPERATURE: process.env.BOTSTACK_TEMPERATURE,
    VERCEL_URL: process.env.VERCEL_URL,
    PHOTON_PROJECT_ID: process.env.PHOTON_PROJECT_ID,
    PHOTON_API_KEY: process.env.PHOTON_API_KEY,
    PHOTON_WEBHOOK_SECRET: process.env.PHOTON_WEBHOOK_SECRET,
    COMPOSIO_WEBHOOK_SECRET: process.env.COMPOSIO_WEBHOOK_SECRET,
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
  },
  {
    skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
    nextPhase: process.env.NEXT_PHASE,
  },
);
