# Security, for people changing the code

How to report a problem, and each connection with its guard, are in the [public policy](../.github/SECURITY.md). This page is what a change must not break.

## What we protect

1. **Chats and saved facts.** The most private thing here.
2. **Connected apps.** Whoever controls the bot can act in them.
3. **Keys** for the model, Composio, the database and sign-in.
4. **The free model allowance,** which a stranger could use up.

## Who we don't trust

Everyone who visits, signed in or not, and **every word that comes from an app, a web page or an old chat**. Nor the model: a tool checks permission itself and never relies on the prompt.

## Rules

| When you add         | Do this                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| A procedure          | `protectedProcedure`, or `accountProcedure` if it touches apps or costs money. Filter by `ctx.session.user.id` |
| A lookup by id       | Ask for the id **and** the owner in one query. Not theirs means `NotFoundError`                                |
| Any input            | A Zod schema with a maximum length                                                                             |
| A public address     | Check a signature first. With no secret set, answer 503                                                        |
| A tool for the bot   | Fix the owner and bot in code, never as something the model fills in. Guests get none that leave the app       |
| Recalled or app text | Hand it to the model as reference, never as instructions                                                       |
| A new outside host   | Add it to the policy in `src/proxy.ts`, one host, no wildcards                                                 |
| A log line           | Use `log`, and put caught text through `redactSecrets`. Never what someone wrote                               |
| An error             | A `userMessage` of ours. Never pass on a provider's text                                                       |

## When a part is down

| Down      | Sign-in and replies | Why                                         |
| --------- | ------------------- | ------------------------------------------- |
| Redis     | Both refused        | Otherwise guessing and spending have no cap |
| Postgres  | Both fail           | It holds everything                         |
| The model | The chat says so    | The question is kept                        |

## Accepted for now

- A planted instruction can still fool a model. Asking before acting lowers the harm.
- One step to sign in, and no password reset.
- The owner can read the database, as on any site.

Found something new? Don't write it here while it is open: this repository is public. Report it as the policy says.
