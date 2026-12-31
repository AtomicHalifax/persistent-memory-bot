import { createBotInput, createBotOutput } from "./create.schema";
import { protectedProcedure } from "~/server/api/trpc";
import { createMainBot } from "~/server/bots/create-main-bot";

/** Creates the caller's one bot with the name and look they chose; refused when they already have it. */
export const create = protectedProcedure
  .input(createBotInput)
  .output(createBotOutput)
  .mutation(({ ctx, input }) => createMainBot(ctx.db, ctx.session.user, input));
