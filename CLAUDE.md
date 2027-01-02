# Nemi

An AI assistant with one memory across all of a person's chats: https://ask-nemi.vercel.app. Next.js, tRPC, Prisma on Postgres, Redis, Vercel AI SDK, Better Auth. Older code says "Botstack", the project it began as.

Read the one you need: [PRODUCT](docs/PRODUCT.md) before adding a feature, [DESIGN](docs/DESIGN.md) before touching a screen, [SECURITY](docs/SECURITY.md) before touching data, sign-in or tools, [CONTRIBUTING](.github/CONTRIBUTING.md) before writing any code, [how it works](docs/how-it-works.md) for the memory.

## Commands

Node 26.15+ and pnpm 12.

| Command                          | What                                                        |
| -------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                       | Run it. Needs `.env`, Postgres and Redis                    |
| `pnpm check`                     | Everything CI runs: lint, format, types, tests, unused code |
| `pnpm test src/server/memory`    | Only the tests under a path                                 |
| `pnpm db:generate --create-only` | Write a migration after a schema change                     |

## One message, in order

`src/app/api/chat/route.ts` checks who is asking → `src/server/channels/web-chat.ts` saves the message → `src/server/agent/run-bot-turn.ts` takes the bot's lock, recalls, builds the prompt and tools, and runs the model → the reply streams out and is saved.

## Rules

- Work on a branch and open a pull request. **Merging to `main` puts it live within minutes.**
- `pnpm check` must pass. After any change to `src/`, `prisma/` or the config, also run the `verify` skill.
- Every query names its owner: `ctx.session.user.id`. Someone else's row answers "not found", never "not allowed".
- Never commit, print or ask for a key. Settings live in `.env` and in Vercel.
- Write for a reader who doesn't code: plain words, short sentences, no claim that wasn't checked.

## Traps

- **Previews share the live database.** Never make a preview apply a migration; the `build` script guards this.
- **Postgres needs the `vector` extension.** `pnpm db:start` launches one that has it; a plain one fails at the first migration.
- **Some indexes are hand-written SQL.** Prisma tries to drop them in new migrations: delete those lines. A test checks.
- **A chat id is chosen by the browser** and is unique across everyone, so always look it up together with its owner.
- **Routines, queues and the schedule run only on Vercel.** Locally their addresses answer 400.
- **`docs/learn/memory.md` is personal.** Never commit it.
