import "server-only";
import type { BetterMemory } from "@bettermemory/core";
import type { LanguageModel, ToolLoopAgentSettings, ToolSet } from "ai";
import { env } from "~/env";
import type { PrismaClient } from "~/generated/prisma/client";
import { db } from "~/server/db";
import { chatModel } from "~/server/agent/_utils/chat-model";
import { composioClient } from "~/server/clients/composio";
import {
  acquireBotLock,
  enforceRateLimit,
  type RateLimitPolicy,
} from "~/server/clients/rate-limit";
import { composioSessionConfig } from "~/server/composio/session-config";
import { composioUserId } from "~/server/identity";
import { createMemory } from "~/server/memory/memory";

/** Everything a turn talks to, so tests can swap in fakes. */
export type AgentDeps = {
  db: PrismaClient;
  model: LanguageModel;
  modelSettings: Pick<ToolLoopAgentSettings, "reasoning" | "temperature">;
  composioTools: (ownerId: string) => Promise<ToolSet>;
  memory: BetterMemory;
  enforceRateLimit: (policy: RateLimitPolicy, ownerId: string) => Promise<void>;
  acquireBotLock: (bot: {
    id: string;
    name: string;
  }) => Promise<{ release: () => Promise<void> }>;
};

const cache: { deps?: Promise<AgentDeps> } = {};

const buildDefaultAgentDeps = async (): Promise<AgentDeps> => {
  const composio = composioClient();
  return {
    db,
    model: chatModel({
      modelId: env.BOTSTACK_DEFAULT_MODEL,
      googleKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
      nvidiaKey: env.NVIDIA_API_KEY,
      gatewayKey: env.AI_GATEWAY_API_KEY,
    }),
    modelSettings: {
      reasoning: env.BOTSTACK_REASONING,
      temperature: env.BOTSTACK_TEMPERATURE,
    },
    composioTools: async (ownerId) => {
      const session = await composio.create(
        composioUserId(ownerId),
        composioSessionConfig(),
      );
      return session.tools();
    },
    memory: await createMemory(db),
    enforceRateLimit,
    acquireBotLock,
  };
};

/** The real model through AI Gateway, Composio, Better Memory on Postgres and Redis limits; built once. */
export const defaultAgentDeps = () => {
  cache.deps ??= buildDefaultAgentDeps().catch((error: unknown) => {
    cache.deps = undefined;
    throw error;
  });
  return cache.deps;
};
