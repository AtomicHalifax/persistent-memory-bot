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

Nemi is an open-source AI assistant that remembers. Tell it something in one chat, and ask about it in another, months later. Press **Start chatting** on the [live site](https://ask-nemi.vercel.app); there is no sign-up.

<p align="center">
  <a href=".github/assets/launch.mp4"><img src=".github/assets/launch.gif" alt="A chatbot says it can't see past chats. Nemi lands on that sentence, and answers from an older chat." width="100%" /></a>
</p>

## What it does

- **Many chats, one memory.** Every chat you ever had is searched before each answer.
- **Works in your apps.** Connect Gmail, Calendar, Notion and hundreds more, then ask in plain words.
- **Forgets when asked.** "Forget my old address" takes it out of what Nemi knows.
- **Free to run.** Open models and free hosting plans, with no card.

## How it remembers

```mermaid
flowchart LR
  M([Your message]) --> A[Last 50 messages]
  M --> B[Lasting facts about you]
  M --> C[Search of every chat]
  A & B & C --> N{{Model}}
  N --> R([Answer])
  N -. saves new facts .-> B
```

On [LoCoMo](https://github.com/snap-research/locomo), a public test of long conversations, the search finds 76% of the evidence a question needs. Plain message search found 50%. [The details, and what it can't do yet](docs/how-it-works.md).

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

[MIT](LICENSE). The video's music is by Sascha Ende, [ende.app](https://ende.app/en) (CC BY 4.0).
