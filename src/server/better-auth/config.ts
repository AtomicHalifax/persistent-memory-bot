import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { z } from "zod";

import {
  maxPasswordLength,
  minPasswordLength,
} from "~/app/_components/sign-in-form.schema";
import { env } from "~/env";
import { maySignUp } from "~/server/better-auth/_utils/may-sign-up";
import { createSignInLimiter } from "~/server/better-auth/_utils/sign-in-limiter";
import { redis } from "~/server/clients/redis";
import { db } from "~/server/db";

const signUpBody = z.object({ email: z.string() });

// Email sign-up skips verification and has no reset, since the app sends no email. Cookies are httpOnly and
// sameSite=lax, and secure on https, which are Better Auth's defaults.
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength,
    maxPasswordLength,
  },
  rateLimit: {
    customStorage: createSignInLimiter(redis),
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 5 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path !== "/sign-up/email") return;
      const body = signUpBody.safeParse(context.body);
      // Better Auth answers a body without an email itself.
      if (!body.success) return;
      const allowed = await maySignUp(db, {
        email: body.data.email,
        allowed: env.ALLOWED_SIGNUP_EMAILS,
      });
      if (!allowed)
        throw new APIError("FORBIDDEN", {
          code: "SIGN_UP_CLOSED",
          message: "Sign-up is closed",
        });
    }),
  },
});
