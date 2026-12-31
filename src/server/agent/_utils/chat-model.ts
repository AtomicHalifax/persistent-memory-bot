import "server-only";
import { createGoogle } from "@ai-sdk/google";
import { createGateway, type LanguageModel } from "ai";

const googlePrefix = "google/";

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
    return createGoogle({ apiKey: googleKey })(
      modelId.slice(googlePrefix.length),
    );
  }
  return createGateway(gatewayKey ? { apiKey: gatewayKey } : {})(modelId);
};
