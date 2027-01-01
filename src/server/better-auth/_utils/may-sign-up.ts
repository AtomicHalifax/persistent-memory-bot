import "server-only";
import type { PrismaClient } from "~/generated/prisma/client";

/**
 * Whether this email may create an account: it is on the list, the list holds *, or nobody has one yet. Every account
 * spends the owner's model and Composio keys, so the door is closed unless the owner opens it.
 */
export const maySignUp = async (
  db: Pick<PrismaClient, "user">,
  input: { email: string; allowed: string[] },
) =>
  input.allowed.includes("*") ||
  input.allowed.includes(input.email.trim().toLowerCase()) ||
  (await db.user.count()) === 0;
