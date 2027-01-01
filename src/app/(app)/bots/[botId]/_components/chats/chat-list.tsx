"use client";

import { useQuery } from "@tanstack/react-query";
import { generateId } from "ai";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ChatRow } from "~/app/(app)/bots/[botId]/_components/chats/chat-row";
import {
  DeleteChatDialog,
  type DeletableChat,
} from "~/app/(app)/bots/[botId]/_components/chats/delete-chat-dialog";
import { Alert } from "~/design-system/components/alert";
import { Button } from "~/design-system/components/button";
import { Skeleton } from "~/design-system/components/skeleton";
import { IconPlus } from "~/design-system/icons";
import { useTRPC } from "~/trpc/react";

const workingRefetchMilliseconds = 3000;

/** Your chats with the bot, the latest first, with a button for a new one. The bot remembers across all of them. */
export function ChatList({
  botId,
  threadId,
}: {
  botId: string;
  /** The chat on the page; a new one is not saved until its first message, so it may not be in the list yet. */
  threadId: string;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const bots = useQuery(trpc.bots.list.queryOptions());
  const working = bots.data?.some((bot) => bot.id === botId && bot.working);
  // A reply can land in a chat you left, so look again while the bot is at work.
  const chats = useQuery(
    trpc.chat.list.queryOptions(
      { botId },
      { refetchInterval: working ? workingRefetchMilliseconds : false },
    ),
  );
  const [deleting, setDeleting] = useState<DeletableChat | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const unsaved = chats.data?.every((chat) => chat.id !== threadId) ?? false;

  return (
    <nav
      aria-label="Chats"
      className="flex min-h-0 w-full flex-1 flex-col gap-3 p-3"
    >
      <Button
        iconStart={<IconPlus />}
        className="w-full justify-start"
        onClick={() => router.push(`/bots/${botId}?chat=${generateId()}`)}
      >
        New chat
      </Button>
      {chats.isPending ? <Skeleton radius="box" className="h-28" /> : null}
      {chats.isError ? (
        <Alert
          tone="critical"
          actions={
            <Button size="sm" onClick={() => void chats.refetch()}>
              Try again
            </Button>
          }
        >
          {chats.error.data?.userMessage ?? "Couldn't load your chats."}
        </Alert>
      ) : null}
      {chats.data ? (
        <ul className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto p-1">
          {unsaved ? (
            <li
              aria-current="page"
              className="rounded-control bg-wash-strong px-2.5 py-2 text-body text-ink"
            >
              New chat
            </li>
          ) : null}
          {chats.data.map((chat) => (
            <ChatRow
              key={chat.id}
              botId={botId}
              chat={chat}
              selected={chat.id === threadId}
              onDelete={() => {
                setDeleting(chat);
                setDeleteOpen(true);
              }}
            />
          ))}
        </ul>
      ) : null}
      {deleting === null ? null : (
        <DeleteChatDialog
          chat={deleting}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onDeleted={() => {
            if (deleting.id === threadId) router.push(`/bots/${botId}`);
          }}
        />
      )}
    </nav>
  );
}
