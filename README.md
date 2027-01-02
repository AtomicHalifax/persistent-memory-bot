<p align="center">
  <a href="https://ask-nemi.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png" />
      <img src=".github/assets/banner-light.png" alt="Nemi. Tell it once. It remembers." width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <b><a href="https://ask-nemi.vercel.app">Try it</a></b> &nbsp;·&nbsp;
  <a href="docs/how-it-works.md">How it works</a> &nbsp;·&nbsp;
  <a href="docs/setup.md">Run your own</a> &nbsp;·&nbsp;
  <a href=".github/SECURITY.md">Security</a>
</p>

Most chatbots forget you when you open a new chat. Nemi doesn't. It is an open-source AI assistant with one memory across all your chats. [Try it](https://ask-nemi.vercel.app) without signing up.

<p align="center">
  <img src=".github/assets/demo.png" alt="In one chat you say when you land in Goa and where you are staying. In a new chat you ask, and Nemi answers correctly." width="760" />
</p>

<p align="center"><sub>Real replies from the live site.</sub></p>

## What it does

|                            |                                                                     |
| -------------------------- | ------------------------------------------------------------------- |
| **Remembers across chats** | Older messages from every chat are searched before each answer.     |
| **Learns lasting facts**   | Your name, plans and preferences are saved, and go into every chat. |
| **Forgets when asked**     | "Forget my old address" hides it from Nemi for good.                |
| **Works in your apps**     | Connect Gmail, Calendar, Notion and more through Composio.          |
| **Costs nothing to run**   | An open model and free hosting plans, with no card.                 |

## How one message travels

<img src=".github/assets/workflow.svg" alt="Your message, the saved facts about you, the last 50 messages and the best older moments go to the model. It can use tools, then replies. New facts are saved." width="100%" />

The looking back happens before the model starts, so most answers need only one call to it.

**Does it work?** On [LoCoMo](https://github.com/snap-research/locomo), a public test of long conversations, the search finds 76% of the evidence a question needs. Plain message search found 50%. It matches words, not meaning, so it can still miss things. [See the numbers and limits](docs/how-it-works.md#how-well-it-works).

## The harness

A model only reads text and writes text. The harness is the code around it that does everything else.

<img src=".github/assets/harness.svg" alt="Six parts around the model: gate, memory, instructions, tools, loop and record." width="100%" />

| Part            | What it does                                   | Code                                                    |
| --------------- | ---------------------------------------------- | ------------------------------------------------------- |
| Gate            | One turn at a time for each bot, with limits   | [`rate-limit.ts`](src/server/clients/rate-limit.ts)     |
| Memory          | Finds older messages and loads the saved facts | [`recall.ts`](src/server/memory/recall.ts)              |
| Instructions    | Who the bot is, how it talks, safety rules     | [`system-prompt.ts`](src/server/agent/system-prompt.ts) |
| Tools           | What it is allowed to do                       | [`build-tools.ts`](src/server/agent/build-tools.ts)     |
| Loop and record | Runs the model, then saves the result          | [`run-bot-turn.ts`](src/server/agent/run-bot-turn.ts)   |

## Run your own

You need Node.js 26.15+, pnpm, Docker and Redis.

```bash
pnpm install
cp .env.example .env    # then fill it in
pnpm db:start           # Postgres in Docker
pnpm db:migrate
pnpm dev
```

[Setup](docs/setup.md) lists every setting and how to put it online.

## Built with

Next.js, Vercel AI SDK, Postgres, Redis, [Better Memory](https://www.npmjs.com/package/@bettermemory/core) and [Composio](https://composio.dev). It started from [botstack](https://github.com/ComposioHQ/botstack), and the star is drawn by [open-bot-avatar](https://github.com/DominikScholz/open-bot-avatar).

Made by [Athrva Raval](https://www.linkedin.com/in/athrva-raval/), who shares what he learns on [Threads](https://www.threads.com/@athrvam__). [Contributions](.github/CONTRIBUTING.md) are welcome.

[MIT](LICENSE).
