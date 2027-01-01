"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { useShowFailure } from "~/app/_hooks/use-show-failure";
import { IconButton } from "~/design-system/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/design-system/components/dropdown-menu";
import { Input } from "~/design-system/components/input";
import { IconDots, IconPen, IconTrash } from "~/design-system/icons";
import { cx } from "~/design-system/lib/cx";
import { chatTitleInput } from "~/server/chats/chat-title.schema";
import { useTRPC, type RouterOutputs } from "~/trpc/react";

/** One chat in the list: a link to it, with a menu to rename or delete it. Renaming happens in place. */
export function ChatRow({
  botId,
  chat,
  selected,
  onDelete,
}: {
  botId: string;
  chat: RouterOutputs["chat"]["list"][number];
  selected: boolean;
  onDelete: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const showFailure = useShowFailure();
  const [draft, setDraft] = useState<string | null>(null);
  const rename = useMutation(
    trpc.chat.rename.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.chat.list.queryFilter({ botId })),
      onError: showFailure,
      onSettled: () => setDraft(null),
    }),
  );
  const save = () => {
    if (draft === null || rename.isPending) return;
    const title = chatTitleInput.safeParse(draft);
    if (!title.success || title.data === chat.title) return setDraft(null);
    rename.mutate({ threadId: chat.id, title: title.data });
  };

  if (draft !== null)
    return (
      <li>
        <Input
          autoFocus
          aria-label="Chat name"
          maxLength={80}
          value={draft}
          disabled={rename.isPending}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === "Enter") save();
            if (event.key !== "Escape") return;
            event.stopPropagation();
            setDraft(null);
          }}
          onBlur={save}
        />
      </li>
    );
  return (
    <li
      className={cx(
        "group flex shrink-0 items-center rounded-control pr-1 hover:bg-wash",
        selected && "bg-wash-strong hover:bg-wash-strong",
      )}
    >
      <Link
        href={`/bots/${botId}?chat=${chat.id}`}
        aria-current={selected ? "page" : undefined}
        title={
          chat.isHome ? "Slack messages and routines arrive here" : undefined
        }
        className="flex min-w-0 flex-1 items-center gap-2 rounded-control py-2 pl-2.5 text-body text-ink focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
      >
        <span
          className={cx(
            "truncate",
            chat.unread && !selected && "font-semibold",
          )}
        >
          {chat.title}
        </span>
        {chat.unread && !selected ? (
          <span className="size-2 shrink-0 rounded-full bg-critical">
            <span className="sr-only">New messages</span>
          </span>
        ) : null}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <IconButton
              size="sm"
              aria-label={`Options for ${chat.title}`}
              className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 data-open:opacity-100 pointer-coarse:opacity-100"
            >
              <IconDots />
            </IconButton>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            icon={<IconPen />}
            onClick={() => setDraft(chat.title)}
          >
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            icon={<IconTrash />}
            tone="critical"
            onClick={onDelete}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
