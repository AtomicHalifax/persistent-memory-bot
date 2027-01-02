---
name: verify
description: Runs the real Nemi app on a throwaway database and tries to break it. Use before merging a change to src/, prisma/ or config, or when asked to verify, test for real or break the app.
---

# Verify

**Stop if `DATABASE_URL` or `REDIS_URL` isn't on this machine.** Work in a temp folder `$T`. Save this stand-in model there as `model.mjs`:

<!-- prettier-ignore -->
```js
import { appendFileSync } from "node:fs";
const real = fetch;
async function* reply(gap) {
  for (const delta of [{ content: "Stand-in " }, { content: "reply." }, {}]) {
    const choice = { index: 0, delta, finish_reason: delta.content ? null : "stop" };
    yield Buffer.from(`data: ${JSON.stringify({ id: "x", choices: [choice] })}\n\n`);
    await new Promise((done) => setTimeout(done, gap));
  }
}
globalThis.fetch = async (url, init) => {
  if (!String(url?.url ?? url).includes("integrate.api.nvidia.com")) return real(url, init);
  appendFileSync(process.env.MODEL_LOG, init.body + "\n");
  const asked = JSON.stringify(JSON.parse(init.body).messages.at(-1));
  if (asked.includes("MODEL-DOWN")) return new Response("provider-detail", { status: 500 });
  return new Response(ReadableStream.from(reply(asked.includes("SLOW") ? 2500 : 0)), { headers: { "content-type": "text/event-stream" } });
};
```

```bash
docker run -d --rm --name nemi-pg -p 5544:5432 -e POSTGRES_PASSWORD=x -e POSTGRES_DB=verify pgvector/pgvector:pg16
docker run -d --rm --name nemi-redis -p 6399:6379 redis:7
export DATABASE_URL=postgres://postgres:x@127.0.0.1:5544/verify REDIS_URL=redis://127.0.0.1:6399 BETTER_AUTH_URL=http://localhost:3100 PORT=3100 BETTER_AUTH_SECRET=$(openssl rand -hex 32) GUEST_ACCESS=on ALLOWED_SIGNUP_EMAILS= BOTSTACK_DEFAULT_MODEL=qwen/stand-in MODEL_LOG=$T/model.jsonl
export {COMPOSIO_API_KEY,COMPOSIO_SLACK_AUTH_CONFIG_ID,COMPOSIO_WEBHOOK_SECRET,AI_GATEWAY_API_KEY,NVIDIA_API_KEY}=none
pnpm build # no Docker: local Postgres with pgvector, psql -f each migration
NODE_OPTIONS="--import $T/model.mjs" pnpm start > $T/app.log 2>&1 &
```

## Attack

Script these over HTTP as two guests, A and B: `POST /api/auth/sign-in/anonymous` with an `origin` header and their own `x-forwarded-for`.

| Try                                                                            | Must happen                                           |
| ------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Signed out: chat, a procedure, a forged webhook. Guest: connect an app         | 401; 403                                              |
| B reads, writes, renames, deletes, stops or streams A's chat                   | 404 or empty; A's rows unchanged                      |
| A tells a fact, then asks in a new chat; B asks too                            | It is in A's model log, never in B's                  |
| Broken JSON, `system` role, blank, 20,001 letters, `\u0000`, half an emoji     | 400, never 500                                        |
| Two messages at once; Stop, then reload, during `SLOW`; `MODEL-DOWN`           | Told to wait; stops; carries on; a plain apology      |
| 41 guest messages, 21 guests, 6 wrong passwords; a 2nd sign-up; another origin | The last of each is refused                           |
| Kill Redis, then Postgres; bring each back; reload during `SLOW`               | A quick error, then all works without an app restart  |
| Browser: send SQL and `<img src=x onerror=alert(1)>`, reload, 375px wide       | Shown as typed, no console errors, no sideways scroll |

Most important: **invent two attacks on what this change touched.**

## Report

One `PASS` or `FAIL` line per check, with what came back. Repeat a `FAIL` before believing it, then say how to reproduce it and who it hurts. Never soften an expectation. List what wasn't run. Fix nothing unless asked. Stop the app and both containers.
