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

1. **The last 50 messages** of this chat go to the model every time.
2. **Core facts** (`USER.md`, `MEMORY.md`) go to the model every time. The bot writes them itself.
3. **Everything ever said, in every chat,** is searched before the model starts, in `src/server/memory/recall.ts`. The best matches are
   put in front of the model, so it can answer in one go. If they are not enough, it searches again with `recall_chat`.

The search uses a word index first ("meetings" finds "meeting"). A word nobody used is tried again by similar spelling,
so typos work. A rare word counts for more than a common one, and the newer of two equal matches wins.

A question and its answer rarely share words: "Which hotel in Goa?", "I booked the Taj." So a message also scores for
the words of the messages around it in the same chat, and comes back together with them.

Every tenth message, if the bot has not saved anything lately, it is reminded to save lasting facts.

Each chat is its own conversation, so a trip plan and a work question don't mix. Core facts and the search are shared, so
what you said in one is known in all. Slack messages, routines and app events arrive in the main chat.

"Forget this" hides the message from the bot for good. The person still sees it in the chat.

## How well it works

Measured on [LoCoMo](https://github.com/snap-research/locomo), ten long chats with 1,531 questions whose evidence is
known. The score is how much of the evidence the search puts in front of the model. The ranking was chosen on five
chats and checked on the other five, which scored the same.

| Search                                | All | One fact | Facts spread over the chat |
| ------------------------------------- | --- | -------- | -------------------------- |
| Best messages with the reply after    | 50% | 60%      | 23%                        |
| Whole moments, ranked with neighbours | 76% | 89%      | 46%                        |

This scores the search, not the answers: no model took part. The data is non-commercial, so it is not in this repo.

Speed on a local Postgres: about 6 ms in a LoCoMo chat. In a chat of 50,000 messages, about 8 ms for a specific fact and
up to 120 ms for a long question of common words. The database being far away adds to that.

## What it can't do yet

- It matches words, not meaning: "what is my diet?" does not find "I am vegetarian" by itself. Core facts and the
  model's own second search cover part of that.
- Facts spread over many messages are found less than half the time.
