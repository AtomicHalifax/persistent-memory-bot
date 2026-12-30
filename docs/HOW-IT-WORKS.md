# How it works

Imagine a brilliant assistant, Mia, who loses her memory after every message. A helper with a diary stands beside her.

```
   1. DOOR      web or Slack
   2. DIARY     the helper whispers what Mia should know
   3. BRAIN     the model thinks  <---+
   4. HANDS     Gmail, calendar... ---+
   5. VOICE     a short, warm reply
   6. NIGHT     the helper tidies the diary   (not built yet)
```

| Layer | Code                                                     | Tool                           |
| ----- | -------------------------------------------------------- | ------------------------------ |
| Door  | `src/app`, `src/modules/channels`                        | Next.js, Better Auth, Composio |
| Diary | `src/server/memory`, `src/modules/memory-presets/hermes` | Better Memory, Postgres        |
| Brain | `src/server/agent/run-bot-turn.ts`                       | Vercel AI SDK, AI Gateway      |
| Hands | `src/server/composio`, `src/server/agent/build-tools.ts` | Composio                       |
| Voice | `src/server/agent/_utils/voice-instructions.ts`          | Our words                      |
| Night | next                                                     | A scheduled routine            |

Redis holds the locks and rate limits. Vercel runs the app, its schedules and its queue.
