# Ho Jaye?

One-minute voice duels that train how you listen and speak. Send a friend one link, play the same round, and find out who's better.

Built for the Sarvam Year-End Hackathon, on the Learn a Skill track.

| Game | What you do | What you learn |
|---|---|---|
| **Dhaba Rush** | Customers shout orders in different languages. Fill the plate and serve before your rival. | Numbers and food words |
| **Ghar Kahan?** | Maa calls you home and says the same thing in a new language each time. Pin the state she's calling from. | Telling languages apart by ear |
| **Ruko Mat!** | A surprise topic appears and you talk, in any language. Two seconds of silence and you're out. Surprise words are worth extra. | Impromptu speaking |

You can play today's round (the same for everyone), duel a friend live by link, get matched with whoever is online, or race someone's saved run. No sign-up.

## Run it

You need Node 22.18 or newer, and Postgres. Docker can provide Postgres.

```sh
docker compose up -d
npm install
npm run dev        # opens on http://localhost:5173
```

To run it the way it's deployed:

```sh
npm run build
npm start          # http://localhost:3000
```

Tests use their own database:

```sh
docker compose exec postgres createdb -U postgres hojaye_test
npm test
npm run typecheck
```

Settings are in [.env.example](.env.example). The server reads real environment variables, so load the file with `node --env-file=.env src/server/main.ts`.

## How Sarvam is used

Challenges are made ahead of time, and every score comes from plain code. The only AI used during a match is Saaras, in Ruko Mat!. If it can't be reached, that topic is scored on seconds alone for both players.

| Sarvam product | Job |
|---|---|
| **Sarvam 105B** | Words each dhaba order the way a real customer would shout it, then counts the food from the transcript as a check |
| **Bulbul v4 Flash** | Speaks every order and every call from Maa |
| **Saaras v4** | Listens to each finished recording to confirm it's clear and in the right language. In Ruko Mat!, it writes down what players said, so the code can find the surprise words |
| **Sarvam Translate (Mayura)** | Puts Maa's sentence into each language, the way people talk at home |

The code picks the answer first. A recording is kept only if Saaras and 105B, given just the audio, arrive back at that same answer.

```sh
export SARVAM_API_KEY=...
node scripts/make-dhaba-rush.ts 5
node scripts/make-ghar-kahan.ts 10
```

The recordings in the repository today are placeholder voices from before the Sarvam key was set up. The scripts above replace them.

## How it fits together

```
src/games/           The game contract, and one folder per game with its rules
src/protocol/        Messages the server sends to phones
src/server/modules/  players, challenges, matches, runs, recordings, sharing
src/server/sarvam/   llm.generate, tts.speak, stt.listen, translator.translate
src/client/          Screens, and one board per game
challenges/          The rounds people play
```

**A game is a set of pure functions** ([src/games/game.ts](src/games/game.ts)): what phones may see, when a player is done, the score, and the answer. It never touches the clock, network or database. A game played by talking adds one function, `readSpeech`, which turns loudness and a transcript into a move. The match engine handles everything else, so live duels, saved runs, daily tables, insights and share cards work for a new game without extra code.

To add a game: write its rules in `src/games/<game>/`, its board in `src/client/boards/`, add both to their registries, and put challenges in `challenges/<game>/`.

**The server decides everything that matters.** Phones send moves. The server times them, checks them and scores them, and phones only see an answer after the step is over.

### More than one server

Accounts, runs and tables are in Postgres, which any number of servers can share. Live state is in four small files in `src/server/modules/matches/`, and today it lives in one server's memory:

| File | Holds | With several servers |
|---|---|---|
| `waiting-queue.ts` | Who is looking for a rival | A Redis list per game |
| `rooms.ts` | Open friend links | Redis keys that expire |
| `player-connections.ts` | Which phone belongs to whom | Redis messages between servers |
| `live-matches.ts` | Matches being played | Stays on the server running the match |

No game changes when that happens.
