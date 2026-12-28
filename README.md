# Ho Jaye?

One-minute voice duels that train how you listen and speak. Send a friend one link, play the same round, and find out who's better.

Built for the Sarvam Year-End Hackathon, on the Learn a Skill track.

| Game              | What you do                                                                                            | What it trains                    |
| ----------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------- |
| **Dhaba Rush**    | Customers shout orders in different languages. Fill the plate and serve before your rival.             | Numbers and food words            |
| **Ghar Kahan?**   | Maa calls and says the same thing in a new language each time. Pin the state she's calling from.       | Telling languages apart by ear    |
| **Ruko Mat!**     | A surprise topic appears and you talk, in any language. Two seconds of silence and you're out.         | Impromptu speaking                |
| **Kya Dekha?**    | Describe a picture aloud in 40 seconds. Code ticks off each detail you say and crosses off lookalikes. | Describing things clearly         |
| **Scam Ya Sach?** | Your phone rings. Hang up the moment you hear the trick, but stay on the line if the caller is real.   | Spotting phone scams              |
| **Mele Mein**     | You're lost in a dark fair. Move your torch and find one voice in the crowd.                           | Following one voice through noise |

You can play today's round (the same for everyone), duel a friend live by link, get matched with whoever is online, or race someone's saved run. No sign-up.

## Run it

You need Node 22.18 or newer.

```sh
npm install
npm run dev:mock   # http://localhost:3000, no Sarvam key needed, no credits spent
```

Without a `DATABASE_URL`, a temporary Postgres runs inside the app and forgets everything when it stops.

`dev:mock` answers in place of Sarvam, so Ruko Mat! and Kya Dekha? always hear the same sentence. `npm run dev` calls the real Sarvam API. To use your key, copy [.env.example](.env.example) to `.env` and run `node --env-file=.env server.ts`.

To run it the way it's deployed:

```sh
npm run build
npm start
```

Checks, which never call Sarvam but do need a real Postgres:

```sh
docker compose up -d
docker compose exec postgres createdb -U postgres hojaye_test
npm test
npm run typecheck
npm run lint
```

## Put it online

[render.yaml](render.yaml) describes the server and its database for [Render](https://render.com)'s free plan: **New > Blueprint**, then pick this repository. Add `SARVAM_API_KEY` on the service's Environment page. Until then, Ruko Mat! scores on seconds alone, Kya Dekha? takes typed or keyboard-dictated descriptions, and every other game works fully.

It also runs on [Vercel](https://vercel.com), where [src/app/api/live](src/app/api/live/route.ts) takes the place of `server.ts`. Set `DATABASE_URL` there to keep players and scores. Two players can only meet if Vercel puts them on the same server, which it usually does while few people are playing, so Render is the better home for real duels.

## How Sarvam is used

Each game calls the Sarvam API directly, right where it needs it. Challenges are made ahead of time and every score comes from plain code. The only AI used during a match is Saaras, which writes down what players say in Ruko Mat! and Kya Dekha?. If it can't be reached, a Ruko Mat! topic is scored on seconds alone and a Kya Dekha? picture scores nobody. `SPEECH_MINUTES_PER_DAY` (60 unless you change it, about ₹30 of credits) caps how much speech is sent each day. After that, the games say so and carry on this way until midnight in India.

| Sarvam product                | Job                                                                                                                                                                                        | Code                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| **Sarvam 105B**               | Words each dhaba order the way a real customer would shout it, then counts the food from the transcript as a check                                                                         | [make-dhaba-rush.ts](src/games/dhaba-rush/make-dhaba-rush.ts) |
| **Bulbul v4 Flash**           | Speaks every order, every call from Maa, every phone caller and everyone at the fair                                                                                                       | each game's `make-*.ts`                                       |
| **Saaras v4**                 | Confirms a recording is clear and in the right language. In Ruko Mat!, writes down what players said so the code can find the surprise words, and in Kya Dekha? the details they described | [speech-reader.ts](src/modules/matches/speech-reader.ts)      |
| **Sarvam Translate (Mayura)** | Puts one sentence into each language, the way people talk at home                                                                                                                          | [make-ghar-kahan.ts](src/games/ghar-kahan/make-ghar-kahan.ts) |

In Dhaba Rush the code picks the plate first. A recording is kept only if Saaras and 105B, given just the audio, arrive back at the same plate.

New challenges, which **spend Sarvam credits**:

```sh
export SARVAM_API_KEY=...
node src/games/dhaba-rush/make-dhaba-rush.ts 5
node src/games/ghar-kahan/make-ghar-kahan.ts 10
node src/games/scam-ya-sach/make-scam-ya-sach.ts 5   # needs ffmpeg
node src/games/mele-mein/make-mele-mein.ts 5
```

A line that was already spoken is never paid for twice. The recordings in the repository today are placeholder voices from before the Sarvam key was set up, and these scripts replace them.

## How it fits together

Next.js, strict TypeScript, Postgres and WebSockets. Everything from outside (requests, phone messages, Sarvam replies, challenge files, settings) is checked with Zod where it enters.

```
server.ts       Next.js, plus live matches over WebSockets at /ws
src/app/        Pages and API routes. /design shows the design system
src/design/     Colours, lettering, buttons, characters, ornaments, sounds
src/games/      The game contract, and one folder per game: rules, board, challenge maker
src/client/     The screens around a game, and the phone's side of a live match
src/modules/    players, challenges, matches, runs, recordings, sharing
src/protocol/   Messages the server sends to phones
challenges/     The rounds people play
```

**A game is a set of pure functions** ([src/games/game.ts](src/games/game.ts)): what phones may see, when a player is done, the score, and the answer. It never touches the clock, network or database. A game played by talking adds one function, `readSpeech`, which turns loudness and a transcript into a move. The match engine handles everything else, so live duels, saved runs, daily tables, insights and share cards work for a new game without extra code. [AGENTS.md](AGENTS.md) has the steps for adding one.

**The server decides everything that matters.** Phones send moves. The server times them, checks them and scores them, and phones only see an answer after the step is over.

### More than one server

Accounts, runs and tables are in Postgres, which any number of servers can share. Live state is in four small files in `src/modules/matches/`, and today it lives in one server's memory:

| File                    | Holds                       | With several servers                  |
| ----------------------- | --------------------------- | ------------------------------------- |
| `waiting-queue.ts`      | Who is looking for a rival  | A Redis list per game                 |
| `rooms.ts`              | Open friend links           | Redis keys that expire                |
| `player-connections.ts` | Which phone belongs to whom | Redis messages between servers        |
| `live-matches.ts`       | Matches being played        | Stays on the server running the match |

No game changes when that happens.
