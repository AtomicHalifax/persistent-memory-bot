import "server-only";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  createGateway,
  wrapLanguageModel,
  type LanguageModel,
  type LanguageModelMiddleware,
} from "ai";

const googlePrefix = "google/";

const hardThinking = new Set(["medium", "high", "xhigh"]);

/** Gemma 4 knows only two thinking levels, minimal and high, not the token budget the SDK turns `reasoning` into. */
const gemmaThinking: LanguageModelMiddleware = {
  transformParams: ({ params: { reasoning, ...params } }) =>
    Promise.resolve({
      ...params,
      providerOptions: {
        ...params.providerOptions,
        google: {
          ...params.providerOptions?.google,
          thinkingConfig: {
            thinkingLevel: hardThinking.has(reasoning ?? "")
              ? "high"
              : "minimal",
          },
        },
      },
    }),
};

/** NVIDIA's models do not share one way to set thinking. Qwen has an on/off switch; the others keep their own default. */
const nvidiaBody = ({
  reasoning_effort: effort,
  ...body
}: Record<string, unknown>): Record<string, unknown> =>
  String(body.model).startsWith("qwen/")
    ? {
        ...body,
        chat_template_kwargs: {
          enable_thinking: hardThinking.has(String(effort)),
        },
      }
    : body;

type ChatModelSettings = {
  modelId: string;
  googleKey?: string;
  nvidiaKey?: string;
  gatewayKey?: string;
};

/** The model that talks. With a Google key, `google/` models go straight to Google; with an NVIDIA key, all others go to NVIDIA's hosted open models. Both have a free plan that needs no card. Without a key for it, a model goes through Vercel's AI Gateway. */
export const chatModel = ({
  modelId,
  googleKey,
  nvidiaKey,
  gatewayKey,
}: ChatModelSettings): LanguageModel => {
  if (googleKey && modelId.startsWith(googlePrefix)) {
    const googleId = modelId.slice(googlePrefix.length);
    const model = createGoogle({ apiKey: googleKey })(googleId);
    return googleId.startsWith("gemma-4")
      ? wrapLanguageModel({ model, middleware: gemmaThinking })
      : model;
  }
  if (nvidiaKey && !modelId.startsWith(googlePrefix)) {
    return createOpenAICompatible({
      name: "nvidia",
      baseURL: "https://integrate.api.nvidia.com/v1",
      apiKey: nvidiaKey,
      includeUsage: true,
      transformRequestBody: nvidiaBody,
    })(modelId);
  }
  return createGateway(gatewayKey ? { apiKey: gatewayKey } : {})(modelId);
};
