import { adminClient } from "../config/supabaseClient";
import ChessChallenge from "../services/challenge";


class ChallengeManager {
  constructor() {
    this.challengeManager = new Map();
  }

  async getCurrentChallenge(userId) {
    if (this.challengeManager.get(userId)?.status === "active") return this.challengeManager(userId);

    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .select("challenge_id moves")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle()
      .throwOnError();
    
    if (!attempt) return null;
    
    const chessChallenge = new ChessChallenge();
    await chessChallenge.load(attempt);
    
    this.challengeManager.set(userId, chessChallenge);
    return chessChallenge;
  }

  async getOrCreatePuzzleChallenge(puzzleId) {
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
    
    if (error?.code === "23505") return this.getOrCreatePuzzleChallenge(puzzleId);

    if (error) throw error;

    return challenge;
  }

  parseMoves(moveText) {
    // tokenize the moves, including both colors into a list: [ "1.", "e4", "{ [%clk 0:01:00] }", "1...", "e6", ...]
    const tokens = moveText.match(/\d+\.(?:\.\.)?|\{[^}]*\}|[^\s{}]+/g) || [];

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

  getRandomGamePly(moves) {
    const total = moves.length;

    // At least 2 full moves played, 1 full move remaining
    const min = 4;
    const max = total - 2;

    if (max < min) return Math.ceil(moves.length / 2);

    return min + Math.floor(Math.random() * (max - min + 1));
  }

  async getOrCreatePositionChallenge(gameId, gamePly) {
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
    
    if (error?.code === "23505") return this.getOrCreatePositionChallenge(gameId, gamePly);

    if (error) throw error;

    return challenge;
  }

  async getRandomChallenge(profile, range = 100) {
    const isPuzzle = Math.random() < 0.5;
    const rating = isPuzzle ? profile.puzzle_rating : profile.position_rating;
    const minRating = rating - range;
    const maxRating = rating + range;

    if (isPuzzle) {
      const { count } = await adminClient
        .from("puzzles")
        .select("id", { count: "exact", head: true })
        .gte("rating", minRating)
        .lte("rating", maxRating)
        .throwOnError();
      
      if (!count) return null;

      const offset = Math.floor(Math.random() * count);

      const { data: puzzle } = await adminClient
        .from("puzzles")
        .select("id")
        .gte("rating", minRating)
        .lte("rating", maxRating)
        .order("rating")
        .order("id")
        .range(offset, offset)
        .single()
        .throwOnError();
      
      const challenge = await this.getOrCreatePuzzleChallenge(puzzle.id);
      return challenge;
      
    } else {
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
        .select("id pgn")
        .gte("average_elo", minRating)
        .lte("average_elo", maxRating)
        .order("average_elo")
        .order("id")
        .range(offset, offset)
        .single()
        .throwOnError();
      
      const moves = this.parseMoves(game.pgn);
      const gamePly = this.getRandomGamePly(moves);

      const challenge = await this.getOrCreatePositionChallenge(game.id, gamePly);
      return challenge;
    }
  }

  async gotoNextChallenge(userId) {
    const currentChallenge = await this.getCurrentChallenge(userId);
    if (currentChallenge) return null;

    const { data: profile } = await adminClient
      .from("profiles")
      .select("puzzle_rating, position_rating")
      .eq("id", userId)
      .single()
      .throwOnError();
    
    const challenge = await this.getRandomChallenge(profile);

    const rating = challenge.puzzle_id ? profile.puzzle_rating : profile.position_rating;
    
    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .insert({
        user_id: userId,
        challenge_id: challenge.id,
        rating_before: rating,
      })
      .select()
      .single()
      .throwOnError();

    const chessChallenge = new ChessChallenge();
    await chessChallenge.load(attempt);
    
    this.challengeManager.set(userId, chessChallenge);
    return chessChallenge;
  }

  async submitMove(userId, move) {
    const currentChallenge = await this.getCurrentChallenge(userId);
    if (!currentChallenge) return { error: "No active challenge" };

    const result = currentChallenge.submitMove(move);
    return { data: result };
  }
}

export const challengeManager = new ChallengeManager();
