# Contributing

Setup is in the [README](../README.md#run-your-own). Tests need no database or Redis. `pnpm check` runs everything CI runs, and has to pass.

Rules marked **(lint)** are enforced by the custom rules in `tools/lint/botstack/`. Fix the code; never turn a rule off.

## Where things are

| Path                       | What                                                      |
| -------------------------- | --------------------------------------------------------- |
| `src/app/`                 | Pages and the few route handlers                          |
| `src/server/memory/`       | How it remembers, and how it finds what was said          |
| `src/server/agent/`        | One turn: the prompt, the model and the tools             |
| `src/server/api/routers/`  | tRPC routers, one procedure per file                      |
| `src/modules/`             | Channels and the memory preset, each behind one interface |
| `src/design-system/`       | Tokens and UI components; read its `INDEX.md` first       |
| `prisma/`                  | Schema and migrations                                     |
| `packages/open-bot-avatar` | The star: a third-party MIT library kept as source        |
| `docs/learn/`              | The idea in 70 lines of Python                            |

## Conventions

**Types**

- Zod schemas are the contracts: infer types from Zod, Prisma or tRPC instead of writing them by hand.
- No `any` **(lint)**, no non-null `!` **(lint)**, no `as` except `as const` **(lint)**. Parse untrusted data with Zod or use `satisfies`.
- Env vars only through `src/env.js` or a module's own `env.ts`, never `process.env` **(lint)**.
- Type-only imports use `import type` **(lint)**.

**Where logic lives**

- Every app operation is a tRPC procedure: `routers/<router>/<procedure>.ts` with `<procedure>.schema.ts` **(lint)** and `<procedure>.test.ts` **(lint)**. A router's `index.ts` only composes.
- A `route.ts` verifies, parses and calls one `~/server/<domain>` function; it never imports Prisma or Composio **(lint)**.
- Client code never `fetch`es the app's own API **(lint)**: it calls procedures through `useTRPC()`. A `"use client"` file never imports `~/server/*` (except `~/server/better-auth/client` and `.schema` files) or `~/modules/*` **(lint)**. No `useEffect` for fetching or syncing.
- Procedures that need a signed-in caller use `protectedProcedure` and scope every query by `ctx.session.user.id`.
- Server files start with `import "server-only"` and log through `log` from `~/server/clients/log`.
- Secrets (tokens, connect links) never reach the model or logs.

**Files and names**

- One component per file **(lint)**, kebab-case file names **(lint)**, named exports except Next.js special files **(lint)**, `const` only **(lint)**, no `src/lib` **(lint)**.
- At most 300 lines and 6 functions per file **(lint, warn)**. Private helpers go in a co-located `_utils/`.
- Names are spelled out and stay the same across layers (`bots.create` → `create.ts` → `createBotOutput`).
- Comments say why, never what, in at most 3 lines per block **(lint)**.

**Errors**

- Error classes live in a co-located `errors.ts` **(lint)**, extend `BotstackError`, and carry a `_tag` and a `userMessage` **(lint)**: what happened and what to do, with no stack traces, provider text, ids or secrets.
- Never interpolate a caught error into a client message **(lint)**. `toTRPCError` maps errors at the boundary; the client shows `error.data.userMessage`.
- Failures are never silent: a failed run records a human `Run.error`, a channel always replies, and the web app shows a toast or an inline error.

**UI**

- Build from `src/design-system/` and follow its `README.md`. Import components by path (`~/design-system/components/<file>`) and icons from `~/design-system/icons`.
- The design system holds only what the app uses: knip fails on an unused component, export or icon. Add one in the change that first uses it.
- Colors come from design-system tokens, never palette classes, hex or `dark:` **(lint)**. Motion values come from `src/styles/motion.ts` **(lint)**.
- Forms use react-hook-form with `zodResolver` and the co-located schema.

**Database**

- Change `prisma/schema.prisma`, run `pnpm db:generate --create-only --name <change>` against a local Postgres and review the SQL. Never `db push`, and never edit a committed migration.
- Only production builds apply migrations. Vercel previews can share the live database, so a pull request must never change it.
- Some indexes are hand-appended SQL that Prisma cannot model. `src/server/testing/migration-guard.test.ts` fails if a new migration drops one: delete that `DROP INDEX` from the generated SQL.
- Better Memory's models sit between the `bettermemory:start` and `bettermemory:end` markers; regenerate them with `pnpm memory:generate`.

## Tests

- Procedure tests call `createTestCaller({ db, userId })` on a `createTestDb()` database, in memory with the real migrations. Call `reset()` between tests and `close()` after.
- Rate limits and the bot lock take `createFakeRedis()` from `~/server/testing/fake-redis`.
- Every new way to fail gets words for the person and a test.
