import "server-only";
import { createGoogle } from "@ai-sdk/google";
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

type ChatModelSettings = {
  modelId: string;
  googleKey?: string;
  gatewayKey?: string;
};

/** The model that talks. A `google/` model goes straight to Google when its own key is set, which has a free plan and needs no card; every other model goes through Vercel's AI Gateway. */
export const chatModel = ({
  modelId,
  googleKey,
  gatewayKey,
}: ChatModelSettings): LanguageModel => {
  if (googleKey && modelId.startsWith(googlePrefix)) {
    const googleId = modelId.slice(googlePrefix.length);
    const model = createGoogle({ apiKey: googleKey })(googleId);
    return googleId.startsWith("gemma-4")
      ? wrapLanguageModel({ model, middleware: gemmaThinking })
      : model;
  }
  return createGateway(gatewayKey ? { apiKey: gatewayKey } : {})(modelId);
};
