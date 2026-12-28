create table if not exists players (
  player_id   uuid primary key,
  token_hash  text not null unique,
  name        text not null,
  face        text not null,
  created_at  timestamptz not null default now()
);

-- Written once per match. Its key is what makes saving a finished match safe to repeat.
create table if not exists matches (
  match_id     uuid primary key,
  game_id      text not null,
  challenge_id text not null,
  mode         text not null,
  finished_at  timestamptz not null default now()
);

-- One player's side of a match. moves_by_step is enough to replay it against someone else.
create table if not exists runs (
  run_id        uuid primary key,
  match_id      uuid not null references matches,
  player_id     uuid not null references players,
  game_id       text not null,
  challenge_id  text not null,
  total_points  integer not null,
  is_win        boolean not null,
  moves_by_step jsonb not null,
  step_scores   jsonb not null,
  finished_at   timestamptz not null default now()
);
create index if not exists runs_by_challenge on runs (challenge_id, finished_at desc);
create index if not exists runs_by_player on runs (player_id, finished_at desc);

-- The primary key keeps only a player's first run of the day.
create table if not exists daily_entries (
  game_id      text not null,
  day          text not null,
  player_id    uuid not null references players,
  run_id       uuid not null references runs,
  total_points integer not null,
  primary key (game_id, day, player_id)
);

create table if not exists ratings (
  game_id    text not null,
  player_id  uuid not null references players,
  rating     integer not null,
  duel_count integer not null,
  primary key (game_id, player_id)
);

create table if not exists language_tallies (
  player_id     uuid not null references players,
  language      text not null,
  correct_count integer not null,
  attempt_count integer not null,
  primary key (player_id, language)
);

-- Only for runs whose player chose to let friends hear them.
create table if not exists recordings (
  run_id     uuid primary key references runs,
  audio_type text not null,
  audio      bytea not null
);

-- How much player speech was sent to Saaras each day in India, so a daily limit survives restarts.
create table if not exists speech_usage (
  day text primary key,
  seconds integer not null
);
