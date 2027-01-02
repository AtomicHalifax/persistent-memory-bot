"use client";

import { Button } from "~/design-system/components/button";
import { EmptyState } from "~/design-system/components/empty-state";

/** What a page shows when it can't load, such as while the database is down. */
export default function PageError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col justify-center">
      <EmptyState
        tone="critical"
        title="This page didn't load"
        description="Something on our side failed. Your chats are safe. Try again in a minute."
        actions={
          <Button variant="primary" onClick={reset}>
            Try again
          </Button>
        }
      />
    </main>
  );
}
