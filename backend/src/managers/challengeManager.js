import { adminClient } from "../config/supabaseClient";
import ChessChallenge from "../models/challenge";
import { getRandomPuzzleChallenge, getRandomPositionChallenge, getMaxMoves } from "../services/challenge";


class ChallengeManager {
  constructor() {
    this.challengeManager = new Map();
  }

  async getCurrentChallenge(userId) {
    if (this.challengeManager.get(userId)?.status === "active") return this.challengeManager(userId);

    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .select("challenge_id, moves")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle()
      .throwOnError();
    
    if (!attempt) return null;
    
    const chessChallenge = new ChessChallenge(attempt);
    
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
    
    const challenge = Math.random() < 0.5 ?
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
    if (!currentChallenge) return { error: "No active challenge" };

    const result = currentChallenge.submitMove(move);

    // update database move made and centipawn in attempt if position

    // if challenge is done, update database status and new rating

    return { data: result };
  }
}

export const challengeManager = new ChallengeManager();
