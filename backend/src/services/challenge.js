import { adminClient } from "../config/supabaseClient.js";


export async function getRandomPuzzleChallenge(rating, range = 100) {
  const minRating = rating - range;
  const maxRating = rating + range;

  const { count } = await adminClient
    .from("puzzles")
    .select("id", { count: "exact", head: true })
    .gte("rating", minRating)
    .lte("rating", maxRating)
    .throwOnError();
  
  if (!count) return null;

  const offset = Math.floor(Math.random() * count);

  // g6g5 f5g4 f2e2 e5g5
  const { data: puzzle } = await adminClient
    .from("puzzles")
    .select("id")
    .eq("id", "ujWHR")
    .single()
    .throwOnError();

  // const { data: puzzle } = await adminClient
  //   .from("puzzles")
  //   .select("id")
  //   .gte("rating", minRating)
  //   .lte("rating", maxRating)
  //   .order("rating")
  //   .order("id")
  //   .range(offset, offset)
  //   .single()
  //   .throwOnError();
  
  const challenge = await getOrCreatePuzzleChallenge(puzzle.id);
  return challenge;
}

export async function getRandomPositionChallenge(rating, range = 100) {
  const minRating = rating - range;
  const maxRating = rating + range;
  
  const { count } = await adminClient
    .from("games")
    .select("id", { count: "exact", head: true })
    .gte("average_elo", minRating)
    .lte("average_elo", maxRating)
    .throwOnError();
  
  if (!count) return null;

  const offset = Math.floor(Math.random() * count);

  const { data: game } = await adminClient
    .from("games")
    .select("id, pgn")
    .eq("id", 2985)
    .single()
    .throwOnError();

  // const { data: game } = await adminClient
  //   .from("games")
  //   .select("id, pgn")
  //   .gte("average_elo", minRating)
  //   .lte("average_elo", maxRating)
  //   .order("average_elo")
  //   .order("id")
  //   .range(offset, offset)
  //   .single()
  //   .throwOnError();
  
  const moves = parseGamePng(game.pgn);
  const gamePly = 19; // getRandomGamePly(moves);

  const challenge = await getOrCreatePositionChallenge(game.id, gamePly);
  return challenge;
}

async function getOrCreatePuzzleChallenge(puzzleId) {
  const { data: existingChallenge } = await adminClient
    .from("challenges")
    .select()
    .eq("puzzle_id", puzzleId)
    .maybeSingle()
    .throwOnError();
  
  if (existingChallenge) return existingChallenge;

  const { data: challenge, error } = await adminClient
    .from("challenges")
    .insert({ puzzle_id: puzzleId })
    .select()
    .single();
  
  if (error?.code === "23505") return getOrCreatePuzzleChallenge(puzzleId);

  if (error) throw error;

  return challenge;
}

export function parseGamePng(gamePng) {
  // tokenize the moves, including both colors into a list: [ "1.", "e4", "{ [%clk 0:01:00] }", "1...", "e6", ...]
  const tokens = gamePng.match(/\d+\.(?:\.\.)?|\{[^}]*\}|[^\s{}]+/g) || [];

  let turn = 0;
  let color = "white";

  const moves = [];
  for (const token of tokens) {
    // token: 1.
    if (/^\d+\.$/.test(token)) {
      turn = parseInt(token);
      color = "white";
      continue;
    }

    // token: 1...
    if (/^\d+\.\.\.$/.test(token)) {
      turn = parseInt(token);
      color = "black";
      continue;
    }

    // parses { [%eval 0.15] [%clk 0:03:00] }
    if (token.startsWith("{")) {
      // split and parse to seconds: [%clk 0:03:00]
      const clock = token.match(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);

      if (clock && moves.length) {
        moves[moves.length - 1].time =
          Number(clock[1]) * 3600 +
          Number(clock[2]) * 60 +
          Number(clock[3]);
      }

      // split and parse evaluations: [%eval 0.15]
      const evaluation = token.match(/\[%eval\s+([#-]?\d+(?:\.\d+)?)\]/);

      if (evaluation && moves.length) {
        const value = evaluation[1];
        moves[moves.length - 1].eval = value.startsWith("#") ? value : Number(value);
      }

      continue;
    }

    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) continue; // skip game result like 1-0 white wins

    if (/^\$\d+$/.test(token)) continue; // skip chess NAG like $1 = Good Move

    moves.push({
      turn,
      color,
      move: token,
      time: null,
      eval: null,
    });

    color = color === "white" ? "black" : "white";
  }

  return moves;
}

function getRandomGamePly(moves) {
  const total = moves.length;

  // At least 2 full moves played, 1 full move remaining
  const min = 4;
  const max = total - 2;

  if (max < min) return Math.ceil(moves.length / 2);

  return min + Math.floor(Math.random() * (max - min + 1));
}

async function getOrCreatePositionChallenge(gameId, gamePly) {
  const { data: existingChallenge } = await adminClient
    .from("challenges")
    .select()
    .eq("game_id", gameId)
    .eq("game_ply", gamePly)
    .maybeSingle()
    .throwOnError();
  
  if (existingChallenge) return existingChallenge;

  const { data: challenge, error } = await adminClient
    .from("challenges")
    .insert({ game_id: gameId, game_ply: gamePly })
    .select()
    .single();
  
  if (error?.code === "23505") return getOrCreatePositionChallenge(gameId, gamePly);

  if (error) throw error;

  return challenge;
}

export function getMaxMoves(rating, minElo = 0, maxElo = 3000) {
  const t = Math.max(0, Math.min(1, (rating - minElo) / (maxElo - minElo)));

  // Weights for numbers 1-5
  const lowElo = [86, 8, 3, 2, 1];
  const highElo = [28, 40, 28, 2.5, 1.5];

  const weights = lowElo.map((w, i) =>
    w + (highElo[i] - w) * t
  );

  let roll = Math.random() * 100;

  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i + 1;
  }

  return 1;
}
