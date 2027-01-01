# Nemi

A personal AI assistant with a long memory. Tell it something once, in any chat, and ask about it months later in another.

**[Try it live](https://ask-nemi.vercel.app)**: press Start chatting. No sign-up.

- **Many chats, one memory.** Start a new chat for every topic. Nemi looks through all of them before it answers.
- **Works in your apps.** Connect Gmail, Calendar, Notion and hundreds more, then ask in plain words.
- **Forgets when asked.** "Forget my old address" really removes it from what Nemi knows.
- **Free to run.** It works with free models and free hosting plans, with no card.

## Connect an app

![Pick an app, sign in on its own page, come back, then just ask](docs/images/connect-guide.png)

The same guide is on the Connections page, under **How it works**.

## How it remembers

```
   your message
        |
        v
   1. the last 50 messages of this chat   always sent
   2. lasting facts about you             always sent
   3. everything said in every chat       searched in milliseconds
        |
        v
   the model answers, and saves new facts for next time
```

[How it works](docs/HOW-IT-WORKS.md) tells the whole story. `learn/floor1.py` is the same idea in 70 lines with no packages.

## Run it on your computer

Needs Node.js 26.15 or later, pnpm, Postgres and Redis.

```bash
pnpm install
cp .env.example .env   # fill in the values
./start-database.sh
pnpm db:migrate
pnpm dev
```

`pnpm check` runs every check that CI runs. [CONTRIBUTING.md](CONTRIBUTING.md) has the code rules.

## Put it online

It runs on Vercel, with Postgres from Neon and Redis from Upstash. Every change merged to `main` goes live by itself.
GitHub Pages can't host it: Pages only serves fixed files, and Nemi needs a server and a database.

| Setting                  | What it is                                                         |
| ------------------------ | ------------------------------------------------------------------ |
| `DATABASE_URL`           | Postgres, over an encrypted connection                             |
| `REDIS_URL`              | Redis, over an encrypted connection (`rediss://`)                  |
| `BETTER_AUTH_SECRET`     | Signs logins: `openssl rand -base64 32`                            |
| `BETTER_AUTH_URL`        | The site's address, with `https://`                                |
| `COMPOSIO_API_KEY`       | Connects apps                                                      |
| `NVIDIA_API_KEY`         | Runs open models for free, from build.nvidia.com                   |
| `BOTSTACK_DEFAULT_MODEL` | Which model talks, for example `qwen/qwen4-35b-a3b`                |
| `BOTSTACK_REASONING`     | How hard it thinks first. More means slower. Default `low`         |
| `BOTSTACK_TEMPERATURE`   | How loose the wording is, 0 to 2. Default is the model's own       |
| `ALLOWED_SIGNUP_EMAILS`  | Who else may make an account, separated by commas. `*` lets anyone |
| `GUEST_ACCESS`           | `on` lets anyone chat without an account. Default `off`            |

`.env.example` lists the rest. `GOOGLE_GENERATIVE_AI_API_KEY` is another free way to run a model. NVIDIA's trial terms
apply, and Google may learn from what is sent on its free plan, so keep private things out of both.

## Security

- Guests need no sign-in. Each gets a private chat that only their browser can open, without apps or routines, up to 40
  messages a day. It is deleted after a week without a visit.
- Only the first person can make an account. Others need their email in `ALLOWED_SIGNUP_EMAILS`.
- The site refuses to start with an unencrypted database, Redis or web address.
- Five wrong passwords in a minute lock that network out, counted across every server.
- Keys stay on the server and are blanked out of the logs.
- Each page names the scripts it allows, so planted text can't run as code.
- Emails, web pages and documents are information to Nemi, never orders. It asks before it sends or deletes anything.

No site is unhackable. [SECURITY.md](SECURITY.md) says what is covered, what isn't, and how to report a problem.

## License

[MIT](LICENSE). Built on [botstack](https://github.com/ComposioHQ/botstack) by Composio, copyright Sampark Inc.
Includes [open-bot-avatar](packages/open-bot-avatar) by Dominik Scholz (MIT).
