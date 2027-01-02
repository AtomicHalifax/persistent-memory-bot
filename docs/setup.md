# Setup

## Put it online

1. Import this repo in Vercel, and add Postgres (Neon) and Redis (Upstash) from its Storage tab. Both have free plans.
2. Add the settings below and deploy.
3. Open the site and make the first account. It is the only one that needs no invitation.

Every change merged to `main` then goes live by itself.

## Settings

| Setting                         | What it is                                                         |
| ------------------------------- | ------------------------------------------------------------------ |
| `DATABASE_URL`                  | Postgres. Outside your own machine it must be encrypted            |
| `REDIS_URL`                     | Redis. Outside your own machine it must start with `rediss://`     |
| `BETTER_AUTH_SECRET`            | Signs logins: `openssl rand -base64 32`                            |
| `BETTER_AUTH_URL`               | The site's address, with `https://`                                |
| `COMPOSIO_API_KEY`              | Connects apps                                                      |
| `COMPOSIO_SLACK_AUTH_CONFIG_ID` | Connects Slack                                                     |
| `NVIDIA_API_KEY`                | Runs open models for free, from build.nvidia.com                   |
| `GOOGLE_GENERATIVE_AI_API_KEY`  | Another free way to run a model                                    |
| `BOTSTACK_DEFAULT_MODEL`        | Which model talks, for example `qwen/qwen4-35b-a3b`                |
| `BOTSTACK_REASONING`            | How hard it thinks first. More is slower. Default `low`            |
| `BOTSTACK_TEMPERATURE`          | How loose the wording is, 0 to 2. Default is the model's own       |
| `GUEST_ACCESS`                  | `on` lets anyone chat without an account. Default `off`            |
| `ALLOWED_SIGNUP_EMAILS`         | Who else may make an account, separated by commas. `*` lets anyone |

`.env.example` has all of them. NVIDIA's trial terms apply, and Google may learn from what is sent on its free plan, so
keep private things out of both.
