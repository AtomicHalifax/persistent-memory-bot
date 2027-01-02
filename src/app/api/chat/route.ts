import { startWebTurn } from "~/server/channels/web-chat";
import { startWebTurnRequest } from "~/server/channels/web-chat.schema";
import { webChatErrorResponse } from "~/server/channels/web-chat-error-response";
import { isStorable } from "~/server/_utils/is-storable";
import { auth } from "~/server/better-auth";
import { InvalidInputError, UnauthorizedError } from "~/server/errors";

// Vercel Hobby's ceiling, and `turnMaxDurationSeconds` (a test keeps them equal); Next needs a literal here.
export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await auth.api
    .getSession({ headers: request.headers })
    .catch((error: unknown) => ({ failure: error }));
  if (session !== null && "failure" in session)
    return webChatErrorResponse(session.failure);
  if (session === null) return webChatErrorResponse(new UnauthorizedError());
  const body = startWebTurnRequest.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success || !isStorable(body.data))
    return webChatErrorResponse(new InvalidInputError());
  return startWebTurn({
    ownerId: session.user.id,
    botId: body.data.botId,
    threadId: body.data.id,
    message: body.data.message,
  });
}
