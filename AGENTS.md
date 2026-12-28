# Working in this repository

## Rules

- **Never call the real Sarvam API without the owner's permission.** Credits are limited. That covers the `make-*.ts` scripts and `npm run dev`. Use `npm run dev:mock`; tests already use the stand-in.
- Call Sarvam directly with `fetch`, in the file that needs it. No shared client or wrapper.
- Check anything from outside with Zod where it enters, and trust the types after that.
- Keep code flat and plain. Add an abstraction only when two real uses need it.
- Name functions after what they do. Comments say why, not what.
- Commit to `main`. Before committing, run `npm run lint`, `npm run typecheck` and `npm test`.

## Adding a game

1. Add its id to `GAME_IDS` in `src/games/game.ts`. The type checker then lists every place that needs it.
2. In `src/games/<game>/`, write:
   - `<game>.types.ts`: the step, what phones see of it, a move, and the answer.
   - `<game>.game.ts`: the rules, as the pure functions in `Game`. `viewStep` must never leak the answer.
   - `<Game>Board.tsx`: draws one step and reports a move. The match screen owns scores, timer and voices.
   - `make-<game>.ts`: makes challenges with Sarvam. Speak through `speakOnce`, so no voice is paid for twice.
3. Add the rules to `registry.ts`, the board to `boards.ts`, and the name, sign, `trains` and `howToWin` to `game-details.ts`.
4. Draw its scene and pick its colours in `src/design/art/scenes.ts` and `src/design/styles/tokens.css`. Look at `/design` first and reuse what's there.
5. Put at least one challenge in `challenges/<game>/`, and test the scoring in `tests/scoring.test.ts`.

A good game takes a minute, needs no explanation beyond one sentence, has one right answer that code can check, and gives a player something to say when they share it.
