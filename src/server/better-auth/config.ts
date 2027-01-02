import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { anonymous } from "better-auth/plugins";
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
import { removeGuest } from "~/server/guests/remove-guest";

const emailBody = z.object({ email: z.string() });
const signInLimiter = createSignInLimiter(redis);

// Better Auth counts tries per address; someone guessing from many addresses is stopped here, per account.
const triesPerAccount = { window: 15 * 60, max: 10 };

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
    customStorage: signInLimiter,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 5 },
      // A classroom may share one address.
      "/sign-in/anonymous": { window: 3600, max: 20 },
    },
  },
  plugins: [
    anonymous({
      emailDomainName: "guest.invalid",
      generateName: () => "Guest",
      // A guest who signs in to an account leaves the guest chats behind; removeGuest also clears what the bot saved.
      disableDeleteAnonymousUser: true,
      onLinkAccount: ({ anonymousUser }) =>
        removeGuest(db, anonymousUser.user.id),
    }),
  ],
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path === "/sign-in/anonymous" && env.GUEST_ACCESS !== "on")
        throw new APIError("FORBIDDEN", {
          code: "GUESTS_CLOSED",
          message: "Guest access is off",
        });
      const body = emailBody.safeParse(context.body);
      // Better Auth answers a body without an email itself.
      if (!body.success) return;
      if (context.path === "/sign-in/email") {
        const { allowed } = await signInLimiter.consume(
          `account:${body.data.email.trim().toLowerCase()}`,
          triesPerAccount,
        );
        if (!allowed)
          throw new APIError("TOO_MANY_REQUESTS", {
            code: "ACCOUNT_TRIES_USED",
            message: "Too many tries for this account",
          });
      }
      if (context.path !== "/sign-up/email") return;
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
