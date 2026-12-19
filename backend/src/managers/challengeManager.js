import { adminClient } from "../config/supabaseClient.js";
import ChessChallenge from "../models/challenge.js";
import { getRandomPuzzleChallenge, getRandomPositionChallenge, getMaxMoves } from "../services/challenge.js";


class ChallengeManager {
  constructor() {
    this.challengeManager = new Map();
  }

  async getCurrentChallenge(userId) {
    let chessChallenge = this.challengeManager.get(userId);
    if (chessChallenge?.attempt.status === "active") return chessChallenge;

    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle()
      .throwOnError();
    
    if (!attempt) return null;
    
    chessChallenge = new ChessChallenge();
    await chessChallenge.load(attempt);
    
    this.challengeManager.set(userId, chessChallenge);
    return chessChallenge;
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
    
    const challenge = Math.random() < 0.5 || true ? // only do puzzles for now. TODO: remove later when checking position challenge
      await getRandomPuzzleChallenge(profile.puzzle_rating) :
      await getRandomPositionChallenge(profile.position_rating);

    const rating = challenge.type === "puzzle" ? profile.puzzle_rating : profile.position_rating;
    
    const maxMoves = challenge.type === "puzzle" ? null : getMaxMoves(rating);
    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .insert({
        user_id: userId,
        challenge_id: challenge.id,
        rating_before: rating,
        max_moves: maxMoves,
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
    if (!currentChallenge) return { data: null, error: "No active challenge" };

    const result = await currentChallenge.submitMove(move);
    return { data: result };
  }
}

export const challengeManager = new ChallengeManager();
