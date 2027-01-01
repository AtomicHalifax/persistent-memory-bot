"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { signInFailureMessage } from "~/app/_utils/sign-in-failure-message";
import { Alert } from "~/design-system/components/alert";
import { Button } from "~/design-system/components/button";
import { authClient } from "~/server/better-auth/client";

/** The way in without an account: one button, then your own private chat. A button, so a crawler never makes guests. */
export function StartChatting() {
  const router = useRouter();
  const start = useMutation({
    mutationFn: () => authClient.signIn.anonymous(),
    onSuccess: ({ error }) => {
      if (error === null) router.refresh();
    },
  });
  const failure = start.data?.error;
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Button
        variant="primary"
        size="lg"
        // Stays busy after success, while the chat loads.
        loading={start.isPending || (start.isSuccess && !failure)}
        onClick={() => start.mutate()}
      >
        Start chatting
      </Button>
      {failure || start.isError ? (
        <Alert tone="critical">
          {signInFailureMessage(failure ?? { status: 0 })}
        </Alert>
      ) : null}
      <p className="max-w-96 text-label font-normal text-ink-secondary">
        No sign-up. Only this browser can open your chats, and they are deleted
        after a week without a visit. Please don&apos;t share passwords or
        secrets.
      </p>
      <Button variant="ghost" size="sm" render={<Link href="/sign-in" />}>
        Have an account? Sign in
      </Button>
    </div>
  );
}
