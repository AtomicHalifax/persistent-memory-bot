import { redirect } from "next/navigation";

import { SignInForm } from "~/app/_components/sign-in-form";
import { Page, PageHeader } from "~/design-system/components/page";
import { getSession } from "~/server/better-auth/server";

export default async function SignInPage() {
  const session = await getSession();
  // A guest may still sign in to an account.
  if (session !== null && session.user.isAnonymous !== true) redirect("/");
  return (
    <main className="flex min-h-dvh flex-col justify-center">
      <Page width="narrow">
        <PageHeader
          className="justify-center text-center"
          title="Sign in to Nemi"
          description={
            session === null
              ? "With an account you can connect your apps."
              : "Your guest chats are deleted when you sign in."
          }
        />
        <SignInForm />
      </Page>
    </main>
  );
}
