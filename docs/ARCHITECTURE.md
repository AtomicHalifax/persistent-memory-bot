# Architecture

A model is text in, text out. The **harness** is everything around it: it picks the context, runs the tools and saves the result.

This is the target. Only the terminal bot in `learn/` exists today.

```mermaid
flowchart LR
  U[Web, Telegram] --> G[Sign-in, lock, rate limit]
  C[Schedules and app events] --> Q[Queue] --> G
  G --> B[Context builder]
  M[(Memory: core facts, past chats)] --> B
  B --> L[Model]
  L -->|needs a tool| T[Tools: apps, memory, schedules]
  T -->|result| L
  L -->|done| R[Reply with memory receipts]
  R --> S[Save transcript and run]
  S --> M
```

## Flows

1. **Chat:** message, lock the bot, build context, model and tool loop, reply, save.
2. **Remember:** the bot spots a durable fact, checks for a conflict, saves or replaces it, shows it to the user with Undo.
3. **Recall:** core facts are always in the prompt. Older chats are searched only when needed.
4. **Proactive:** a schedule or app event starts the same loop with nobody typing.
5. **Connect an app:** the bot sends a secure link. The user signs in there, and the model never sees the secret.

## Tools

| Job | Tool | From |
|---|---|---|
| Learning floors | Python standard library, Ollama | Floor 1 |
| Agent loop | Vercel AI SDK | Floor 6 |
| Models | Vercel AI Gateway | Floor 6 |
| Memory | Our own plugin on `@bettermemory/core` | Floor 6 |
| Apps and events | Composio | Floor 6 |
| Web app | Next.js, tRPC, Tailwind | Floor 6 |
| Data | Postgres (Neon) with Prisma, Redis (Upstash) | Floor 6 |
| Sign-in | Better Auth | Floor 6 |
| Telegram | Photon | Floor 6 |
