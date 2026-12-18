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

  async gotoNextChallenge(userId) {
    const currentChallenge = await this.getCurrentChallenge(userId);
    if (currentChallenge) return null;

    const challenge = getRandomChallenge(userId);

    const { data: profile } = await adminClient
      .from("profiles")
      .select("puzzle_rating, position_rating")
      .eq("id", userId)
      .single()
      .throwOnError();
    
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
