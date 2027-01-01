import { redirect } from "next/navigation";

import { SignInForm } from "~/app/_components/sign-in-form";
import { Page, PageHeader } from "~/design-system/components/page";
import { getSession } from "~/server/better-auth/server";
import { ensureMainBot } from "~/server/bots/ensure-main-bot";
import { db } from "~/server/db";

export default async function Home() {
  const session = await getSession();

  if (session) {
    const bot = await ensureMainBot(db, session.user);
    redirect(`/bots/${bot.id}`);
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center">
      <Page width="narrow">
        <PageHeader
          className="justify-center text-center"
          title="Nemi"
          description="Your personal assistant that remembers. Sign in or create an account to start."
        />
        <SignInForm />
      </Page>
    </main>
  );
}
