# Plan

## The bet

Do not compete on app count. Win on **memory you can trust**:

1. **Receipts:** every reply can show which memories it used.
2. **Control:** see, edit, delete and undo any memory. Botstack's memory tab only lists and reads.
3. **Change over time:** a new fact replaces the old one, and the history is kept.
4. **Proof:** a public memory test suite, with scores published for this bot and for the stock presets.

## Floors

| Floor | Build | Done when |
|---|---|---|
| 1 | Terminal bot with `memory.md` | A fact survives a restart (done) |
| 2 | `save_memory` tool | It saves durable facts and skips passing ones on a labelled set |
| 3 | Size cap, replace, delete | "Moved to London" replaces "Lives in Ahmedabad" |
| 4 | Search over old chats | It finds a fact from an old chat that is not in core memory |
| 5 | Memory tests | One command prints a score for each skill |
| 6 | Botstack with our memory, web UI, Telegram | A stranger can sign in and use it |
| 7 | Company project | Separate repo |

## Memory tests (Floor 5)

- Remembers a stated fact in a new session
- Uses the newest fact after a change
- Says "I don't know" when it was never told
- Really forgets after a delete
- Ignores instructions hidden in an email or web page that ask it to save something
- Never shows one user's memory to another

## How we work

1. Decide the riskiest question first.
2. Write "done when" before code.
3. Ship one thin slice at a time, with a test.
4. Every change goes through a pull request and CI.
5. Write down each big decision and why.
6. Measure before claiming "better".

## Interface

Chat on the left, live memory on the right. A new memory slides in with **Keep / Edit / Undo**. Tapping a reply highlights the memories it used. Bright, calm and phone-first.
