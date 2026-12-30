# Persistent Memory Bot

A colourful personal AI agent that remembers you without being asked. Playful like Muse, calm like Instinct.

Web first, then Slack. Built on [botstack](https://github.com/ComposioHQ/botstack) (MIT) by Composio.

- [How it works](docs/HOW-IT-WORKS.md): the story, the layers and the stack
- [Plan](docs/PLAN.md): what we decided, what is next
- `learn/floor1.py`: the same idea in 70 lines, with no packages

## Run it

Needs Node.js 26.15 or later, pnpm, Postgres and Redis.

```bash
pnpm install
cp .env.example .env   # fill in the values
./start-database.sh
pnpm db:migrate
pnpm dev
```

`pnpm check` runs every check that CI runs. [CONTRIBUTING.md](CONTRIBUTING.md) has the code rules.

## Tune the feel

| Setting                  | What it does                                | Default                 |
| ------------------------ | ------------------------------------------- | ----------------------- |
| `BOTSTACK_DEFAULT_MODEL` | Which model talks                           | `meta/muse-ember`       |
| `BOTSTACK_REASONING`     | How hard it thinks first: more means slower | `low`                   |
| `BOTSTACK_TEMPERATURE`   | How loose the wording is, 0 to 2            | the model's own default |

The voice itself lives in `src/server/agent/_utils/voice-instructions.ts`.

## License

[MIT](LICENSE). Based on botstack, copyright Sampark Inc. Includes [open-bot-avatar](packages/open-bot-avatar) by
Dominik Scholz (MIT) and started from [create-t3-app](https://github.com/t3-oss/create-t3-app) (MIT).
