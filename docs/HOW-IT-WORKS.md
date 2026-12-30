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

## How it remembers

There are three places a fact can come from, fastest first:

1. **The last 50 messages** go to the model every time.
2. **Core facts** (`USER.md`, `MEMORY.md`) go to the model every time. The bot writes them itself.
3. **Everything ever said** is searched before the model starts, in `src/server/memory/recall.ts`. The best matches are
   put in front of the model, so it can answer in one go. If they are not enough, it searches again with `recall_chat`.

The search uses a word index first ("meetings" finds "meeting"). A word nobody used is tried again by similar spelling,
so typos work. A rare word counts for more than a common one. When two messages match equally, the newer one wins.

Measured on a local Postgres with 145,000 messages, in a chat of 50,000: about 5 ms for a specific fact and 60 ms for
common words. The database being far away adds to that.

It matches words, not meaning: "what is my diet?" does not find "I am vegetarian" by itself. Core facts and the model's
own second search cover much of that. Search by meaning comes next if the memory tests show we need it.

"Forget this" hides the message from the bot for good. The person still sees it in the chat.
