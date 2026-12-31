import "server-only";
import { BotstackError } from "~/server/errors";

export class OneBotPerAccountError extends BotstackError {
  readonly _tag = "OneBotPerAccountError";
  readonly trpcCode = "CONFLICT";
  readonly userMessage = "You already have your bot. Each account has one.";

  constructor() {
    super("account already has a bot");
  }
}
