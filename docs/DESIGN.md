# Design

Calm, white and quiet, so the conversation is the loudest thing on the screen. The star is the one playful part. Full component rules: [`src/design-system/README.md`](../src/design-system/README.md). What exists already: [`INDEX.md`](../src/design-system/INDEX.md).

## The look

| Part     | Choice                                                                                  |
| -------- | --------------------------------------------------------------------------------------- |
| Surfaces | White page, grey fills, thin lines. Shadows only on things that float                   |
| Type     | Geist. Geist Mono only for code, ids and keys                                           |
| Blue     | `action`: the main button, links and focus. At most one main button per view            |
| Teal     | Nemi's own colour, `#2fbfa0`, set in `src/styles/bot-palette.ts`. Your messages wear it |
| Corners  | 6px on controls and cards, 12px on chat bubbles                                         |
| Dark     | Follows the computer. Tokens change, so a screen needs no extra work                    |
| Motion   | 180 to 320 ms, from `src/styles/motion.ts`. Respects "reduce motion"                    |

## The chat screen

From left to right: bots, chats, the conversation, and a side panel that can close. Yours on the right in teal, Nemi's on the left in grey. On a phone the chats and the panel fold away; the strip of bots stays.

- A reply shows the star at once, then streams. Never an empty wait.
- A failure is written in the chat, in words, next to what caused it.
- An empty screen says what to do first.

## Rules

- Use a token, never a hex code or a Tailwind colour. Lint stops both.
- Use a component from the index before making one. Delete one that nothing uses.
- No tile, circle or box around an icon or logo.
- One word per action everywhere. The button that finishes a dialog names what it does: "Save", not "OK".
- Everything works by keyboard, keeps its focus ring, and fits a screen 375px wide without scrolling sideways.

## Words

- Plain, short and specific. Sentence case. No exclamation marks.
- An error says what happened and what to do next. Never an id, a code or another company's message.
- Say "chat", "app", "routine" and "account". Never "thread", "toolkit", "cron" or "user".

## The README and its pictures

Star, one line, a real conversation from the live site, then hand-drawn SVGs on light grey (`#f4f5f5`) with teal for our code and amber for the model. No invented replies presented as real.
