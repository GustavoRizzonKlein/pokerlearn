# 🃏 PokerLearn

Learn **Texas Hold'em** by playing against AI opponents, with a coach that explains every decision.

Most poker apps are either casinos or tools for experienced players. PokerLearn is built for beginners:
you play real hands, and after every move you see whether it was a good one and why.

## Features

- **Full No-Limit Texas Hold'em**: blinds, dealer button, minimum raises, all-ins and side pots
- **1 to 5 AI opponents** with three difficulty levels:
  - **Easy**: loose and passive, calls too much and rarely bluffs
  - **Medium**: follows basic pot odds and bluffs a little
  - **Hard**: calculates odds, varies bet sizes, bluffs and sets traps
- **Coach** on every decision:
  - your chance of winning, estimated with a Monte Carlo simulation
  - the minimum chance you need for a call to pay off (pot odds)
  - a suggested move with a plain-language explanation
  - a verdict after you act: *good move*, *risky* or *too expensive*
- **Showdown highlights** the five cards that make the winning hand
- **Hand rankings** reference available at any time during a hand

## Tech stack

| Layer | Technology |
|---|---|
| App | React Native · Expo · Expo Router |
| Language | TypeScript |
| Tests | Jest |
| Platforms | Android · iOS · Web |

## Architecture

All the poker logic lives in [`src/engine`](src/engine): plain TypeScript with no React dependency,
so it can be tested on its own.

| File | Responsibility |
|---|---|
| `cards.ts` · `deck.ts` | Card notation (`Ah`, `Td`…), seeded shuffling and dealing |
| `evaluator.ts` | Best 5-card hand out of 7, hand names and tie-breaks |
| `fast-eval.ts` | Bitmask evaluator that scores a hand as a single number, used in simulations |
| `game.ts` | Hand state machine: betting rounds, streets, all-in run-outs and side pots |
| `ai.ts` | Monte Carlo equity estimate and the bot strategy for each difficulty |
| `coach.ts` | Advice for the player and the verdict on each action |

The screens are in [`src/app`](src/app) (setup and table) and the UI pieces in
[`src/components/poker`](src/components/poker).

## Running locally

Requirements: Node.js 22 or later.

```bash
npm install
npx expo start
```

Then press `w` to open it in the browser, or scan the QR code with the **Expo Go** app.

## Tests

```bash
npm test
```

The test suite covers hand evaluation, betting rules, side pots, the coach, and full games
between bots that check no chips are created or lost.
