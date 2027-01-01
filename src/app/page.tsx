import { redirect } from "next/navigation";

import { SignInForm } from "~/app/_components/sign-in-form";
import { StartChatting } from "~/app/_components/start-chatting";
import { Page, PageHeader } from "~/design-system/components/page";
import { env } from "~/env";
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
          description="A personal assistant that remembers what you tell it, in every chat."
        />
        {env.GUEST_ACCESS === "on" ? <StartChatting /> : <SignInForm />}
      </Page>
    </main>
  );
}
