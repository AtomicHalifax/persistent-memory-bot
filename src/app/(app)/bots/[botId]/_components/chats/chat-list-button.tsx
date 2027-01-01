"use client";

import { useState } from "react";

import { ChatList } from "~/app/(app)/bots/[botId]/_components/chats/chat-list";
import { IconButton } from "~/design-system/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/design-system/components/popover";
import { IconChatBubble } from "~/design-system/icons";

/** The chat list on a screen too narrow for its own column: a button that opens it. */
export function ChatListButton({
  botId,
  threadId,
}: {
  botId: string;
  threadId: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <IconButton
            size="lg"
            aria-label="Chats"
            className="absolute left-3 xl:hidden"
          >
            <IconChatBubble />
          </IconButton>
        }
      />
      <PopoverContent align="start" className="max-h-[70dvh] w-72 p-0">
        <ChatList botId={botId} threadId={threadId} />
      </PopoverContent>
    </Popover>
  );
}
