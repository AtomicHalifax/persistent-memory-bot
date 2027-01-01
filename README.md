# Persistent Memory Bot

Nemi, a personal AI assistant with a long memory. Ask about anything you ever told it and it answers fast.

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

To chat for free without a card, set `GOOGLE_GENERATIVE_AI_API_KEY` to a Google AI Studio key and
`BOTSTACK_DEFAULT_MODEL` to `google/gemma-4-31b-it`. Google may use what is sent on its free plan to improve
its products, so keep private things out of it.

For other open models, set `NVIDIA_API_KEY` to a free key from build.nvidia.com and `BOTSTACK_DEFAULT_MODEL` to
`qwen/qwen4-35b-a3b` or `thinkingmachines/inkling-2-small`. NVIDIA's trial terms apply.

The voice itself lives in `src/server/agent/_utils/voice-instructions.ts`.

## License

[MIT](LICENSE). Based on botstack, copyright Sampark Inc. Includes [open-bot-avatar](packages/open-bot-avatar) by
Dominik Scholz (MIT) and started from [create-t3-app](https://github.com/t3-oss/create-t3-app) (MIT).
