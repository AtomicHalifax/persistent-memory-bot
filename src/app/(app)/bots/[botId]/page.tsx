import { notFound, redirect } from "next/navigation";

import { ChatList } from "~/app/(app)/bots/[botId]/_components/chats/chat-list";
import { WebChat } from "~/app/(app)/bots/[botId]/_components/chat/web-chat";
import { TurnStoppedError } from "~/server/agent/errors";
import { getSession } from "~/server/better-auth/server";
import { loadWebChat } from "~/server/channels/web-chat";
import { webChatId } from "~/server/channels/web-chat.schema";
import { HydrateClient, prefetch, trpc } from "~/trpc/server";

export default async function BotChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ botId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (session === null) redirect("/");
  const { botId } = await params;
  const query = await searchParams;
  const asked = webChatId.safeParse(query.chat).data;
  // Loaded here so the user's message survives a reload mid-reply; the reply itself resumes from Redis.
  const chat = await loadWebChat({
    ownerId: session.user.id,
    botId,
    threadId: asked,
  });
  if (chat === null) notFound();
  // The address always names the chat, so a reload can't swap it. Composio's own parameters pass through.
  if (asked === undefined) {
    const named = new URLSearchParams(
      Object.entries(query).flatMap(([key, value]) =>
        typeof value === "string" ? [[key, value]] : [],
      ),
    );
    named.set("chat", chat.threadId);
    redirect(`/bots/${chat.bot.id}?${named}`);
  }
  // The panel renders on the server even while closed, so its data is prefetched.
  // No accounts prefetch: Composio latency must not delay the chat, so the Apps tab loads them itself.
  await Promise.all([
    prefetch(trpc.routines.list.queryOptions({ botId: chat.bot.id })),
    prefetch(trpc.triggers.list.queryOptions({ botId: chat.bot.id })),
    prefetch(trpc.runs.list.queryOptions({ botId: chat.bot.id })),
    prefetch(trpc.memory.list.queryOptions({ botId: chat.bot.id })),
    // Read again after loading the chat marked it read, so the rail and the list drop its unread marker.
    prefetch(trpc.bots.list.queryOptions()),
    prefetch(trpc.chat.list.queryOptions({ botId: chat.bot.id })),
  ]);
  return (
    <HydrateClient>
      <div className="flex">
        <div className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-line xl:flex">
          <ChatList botId={chat.bot.id} threadId={chat.threadId} />
        </div>
        <div className="min-w-0 flex-1">
          <WebChat
            // Each chat is its own conversation: its messages, stream and draft never carry over.
            key={chat.threadId}
            bot={chat.bot}
            threadId={chat.threadId}
            initialMessages={chat.messages}
            stoppedNote={new TurnStoppedError().userMessage}
          />
        </div>
      </div>
    </HydrateClient>
  );
}
