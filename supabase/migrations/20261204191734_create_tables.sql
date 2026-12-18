-- Puzzles

create table public.puzzles (
  id text primary key,
  fen text not null,
  moves text not null,
  rating smallint not null,
  rating_deviation smallint not null,
  popularity smallint not null,
  nb_plays integer not null,
  themes text not null,
  game_url text not null,
  opening_tags text,
  daily_date bigint
);

create index puzzles_rating_idx
on public.puzzles (rating);

-- Games

create table public.games (
  id bigint generated always as identity primary key,
  event text not null,
  site text not null unique,
  date date,
  round text,
  white_player text not null,
  black_player text not null,
  result text not null,
  utc_date date,
  utc_time time without time zone,
  white_elo smallint,
  black_elo smallint,
  average_elo integer generated always as (
    (white_elo::integer + black_elo::integer) / 2
  ) stored,
  white_rating_diff smallint,
  black_rating_diff smallint,
  white_title text,
  black_title text,
  eco text,
  opening text,
  time_control text,
  termination text,
  pgn text not null
);

create index games_white_player_idx
on public.games (white_player);

create index games_black_player_idx
on public.games (black_player);

create index games_white_elo_idx
on public.games (white_elo);

create index games_black_elo_idx
on public.games (black_elo);

create index games_utc_date_idx
on public.games (utc_date);

create index games_time_control_idx
on public.games (time_control);

create index games_average_elo_id_idx
on public.games (average_elo, id);

-- Challenges

create table public.challenges (
  id bigint generated always as identity primary key,
  puzzle_id text references public.puzzles(id),
  game_id bigint references public.games(id),
  game_ply smallint,
  type text generated always as (
    case
      when puzzle_id is not null then 'puzzle'
      when game_id is not null then 'position'
    end
  ) stored not null,
  created_at timestamptz not null default now(),

  constraint valid_challenge check (
    (
      puzzle_id is not null
      and game_id is null
      and game_ply is null
    )
    or
    (
      puzzle_id is null
      and game_id is not null
      and game_ply is not null
      and game_ply >= 0
    )
  )
);

create unique index challenges_unique_puzzle_idx
on public.challenges (puzzle_id)
where puzzle_id is not null;

create unique index challenges_unique_game_position_idx
on public.challenges (game_id, game_ply)
where game_id is not null;

-- Profiles

create table public.profiles (
  id uuid primary key
    references auth.users(id)
    on delete cascade,

  username text not null unique,
  puzzle_rating smallint not null default 1500,
  position_rating smallint not null default 1500,
  created_at timestamptz not null default now()
);

create unique index profiles_username_lower_idx
on public.profiles (lower(username));

-- Versus

create table public.versus (
  id bigint generated always as identity primary key,

  player1_id uuid not null
    references public.profiles(id),
  player2_id uuid not null
    references public.profiles(id),
  winner_id uuid
    references public.profiles(id),

  player1_score integer not null default 0,
  player2_score integer not null default 0,

  max_rounds smallint not null default 10,
  round_time_seconds integer not null default 30,
  points_to_win integer,

  status text not null default 'pending',
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,

  check (player1_id <> player2_id),
  check (max_rounds > 0),
  check (round_time_seconds > 0),
  check (points_to_win > 0),
  check (player1_score >= 0),
  check (player2_score >= 0),
  check (
    winner_id is null
    or winner_id in (player1_id, player2_id)
  ),
  check (
    status in ('pending', 'active', 'completed', 'cancelled')
  ),
  check (status = 'completed' or winner_id is null)
);

-- Versus Rounds

create table public.versus_rounds (
  id bigint generated always as identity primary key,

  versus_id bigint not null
    references public.versus(id) on delete cascade,

  challenge_id bigint not null
    references public.challenges(id),

  round_number smallint not null,

  winner_id uuid
    references public.profiles(id),

  status text not null default 'pending',

  started_at timestamptz,
  ends_at timestamptz,
  completed_at timestamptz,

  unique (versus_id, round_number),

  check (round_number > 0),
  check (ends_at > started_at),
  check (
    status in ('pending', 'active', 'evaluating', 'completed', 'cancelled')
  ),
  check (status = 'completed' or winner_id is null)
);

-- Versus Submission

create table public.versus_submissions (
  id bigint generated always as identity primary key,

  round_id bigint not null
    references public.versus_rounds(id) on delete cascade,

  player_id uuid not null
    references public.profiles(id),

  moves text,
  is_correct boolean,
  centipawn_loss integer,
  points_awarded integer not null default 0,

  submitted_at timestamptz,
  locked_at timestamptz,

  unique (round_id, player_id),

  check (points_awarded >= 0),
  check (centipawn_loss >= 0)
);

-- Challenge Attempts

create table public.challenge_attempts (
  id bigint generated always as identity primary key,

  user_id uuid not null
    references public.profiles(id),

  challenge_id bigint not null
    references public.challenges(id),

  moves text[] not null default '{}',
  status text not null default 'active',
  is_correct boolean,
  centipawn_loss integer[] not null default '{}',
  max_moves smallint check (max_moves > 0),

  rating_before smallint,
  rating_after smallint,
  time_taken_ms integer,

  started_at timestamptz not null default now(),
  completed_at timestamptz,

  check (
    status in ('active', 'completed', 'skipped')
  ),
  check (time_taken_ms >= 0),
  check (centipawn_loss >= 0),
  check (completed_at >= started_at)
);

create index challenge_attempts_user_id_idx
on public.challenge_attempts (user_id);

create index challenge_attempts_challenge_id_idx
on public.challenge_attempts (challenge_id);

create unique index challenge_attempts_active_user_idx
on public.challenge_attempts (user_id)
where status = 'active';

-- Matches

create table public.matches (
  id bigint generated always as identity primary key,

  white_player_id uuid not null
    references public.profiles(id),

  black_player_id uuid not null
    references public.profiles(id),

  winner_id uuid
    references public.profiles(id),

  fen text not null default
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',

  pgn text not null default '',
  result text not null default '*',
  status text not null default 'pending',
  termination text,
  rated boolean not null default false,

  initial_time_seconds integer not null default 300,
  increment_seconds integer not null default 0,

  white_time_ms integer,
  black_time_ms integer,

  last_move_at timestamptz,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,

  check (white_player_id <> black_player_id),

  check (
    winner_id is null
    or winner_id in (white_player_id, black_player_id)
  ),

  check (
    status in ('pending', 'active', 'completed', 'cancelled')
  ),

  check (
    result in ('1-0', '0-1', '1/2-1/2', '*')
  ),

  check (initial_time_seconds > 0),
  check (increment_seconds >= 0),
  check (white_time_ms >= 0),
  check (black_time_ms >= 0)
);

create index matches_white_player_id_idx
on public.matches (white_player_id);

create index matches_black_player_id_idx
on public.matches (black_player_id);

create index matches_winner_id_idx
on public.matches (winner_id);

-- Database Security and Access Control

alter table public.puzzles enable row level security;
alter table public.games enable row level security;
alter table public.challenges enable row level security;
alter table public.profiles enable row level security;
alter table public.challenge_attempts enable row level security;
alter table public.versus enable row level security;
alter table public.versus_rounds enable row level security;
alter table public.versus_submissions enable row level security;
alter table public.matches enable row level security;

-- Remove existing client privileges
revoke all on table
  public.puzzles,
  public.games,
  public.challenges,
  public.profiles,
  public.challenge_attempts,
  public.versus,
  public.versus_rounds,
  public.versus_submissions,
  public.matches
from public, anon, authenticated;

-- Allow authenticated users to read permitted rows
grant select on table
  public.profiles,
  public.challenge_attempts,
  public.versus,
  public.versus_rounds,
  public.versus_submissions,
  public.matches
to authenticated;

-- Allow username changes
grant update (username)
on public.profiles
to authenticated;

-- Allow trusted backend access
grant all on table
  public.puzzles,
  public.games,
  public.challenges,
  public.profiles,
  public.challenge_attempts,
  public.versus,
  public.versus_rounds,
  public.versus_submissions,
  public.matches
to service_role;

-- Poliicies

  -- Profiles

create policy "Users can read profiles"
on public.profiles
for select
to authenticated
using (true);

create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

  -- Challenge Attemps

create policy "Users can read own attempts"
on public.challenge_attempts
for select
to authenticated
using (auth.uid() = user_id);

  -- Versus

create policy "Players can read own versus"
on public.versus
for select
to authenticated
using (
  auth.uid() in (player1_id, player2_id)
);

  -- Versus rounds

create policy "Players can read own versus rounds"
on public.versus_rounds
for select
to authenticated
using (
  exists (
    select 1
    from public.versus v
    where v.id = versus_rounds.versus_id
    and auth.uid() in (v.player1_id, v.player2_id)
  )
);

  -- Versus submissions

create policy "Players can read own submissions"
on public.versus_submissions
for select
to authenticated
using (auth.uid() = player_id);

  -- Matches

create policy "Players can read own matches"
on public.matches
for select
to authenticated
using (
  auth.uid() in (white_player_id, black_player_id)
);