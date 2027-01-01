"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useShowFailure } from "~/app/_hooks/use-show-failure";
import { ConfirmDialog } from "~/design-system/components/confirm-dialog";
import { useTRPC } from "~/trpc/react";

export type DeletableChat = { id: string; title: string };

/** Asks before deleting a chat, which cannot be undone, and says what the bot still knows afterwards. */
export function DeleteChatDialog({
  chat,
  open,
  onOpenChange,
  onDeleted,
}: {
  chat: DeletableChat;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const showFailure = useShowFailure();
  const remove = useMutation(
    trpc.chat.remove.mutationOptions({
      onSuccess: async () => {
        onDeleted();
        await queryClient.invalidateQueries(trpc.chat.list.queryFilter());
      },
      onError: showFailure,
    }),
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Delete "${chat.title}"?`}
      description="Its messages are deleted for good. Facts already saved in Memory stay."
      confirmLabel="Delete"
      tone="critical"
      onConfirm={() => remove.mutateAsync({ threadId: chat.id })}
    />
  );
}
