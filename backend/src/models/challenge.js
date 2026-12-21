import Chess from "../../../Logicore/chess.js";
import { requestAnalysis } from "../services/analysis.js";
import { GAME_STATUS, PIECE_COLOR } from "../../../Logicore/chess_constants.js";
import { adminClient } from "../config/supabaseClient.js";
import { parseGamePng } from "../services/challenge.js";


export default class ChessChallenge {
  // Type
  static PUZZLE = "puzzle";
  static POSITION = "position";

  constructor() {
    // this.attempt.status = active, completed, skipped
    // this.attempt.solved = null - not evaluated yet, true - solved, false - failed
    this.chess = null;
    this.user = null;
    this.attempt = null;
    this.challenge = null;
    this.isLastMove = false;
  }

  async load(attempt) {
    this.attempt = attempt;
    this.attempt.moves = [];
    this.attempt.centipawn_losses = [];
    
    const { data: user } = await adminClient
      .from("profiles")
      .select("id, puzzle_rating, position_rating")
      .eq("id", this.attempt.user_id)
      .single()
      .throwOnError();
    this.user = user;

    const { data: challenge } = await adminClient
      .from("challenges")
      .select("*")
      .eq("id", this.attempt.challenge_id)
      .single()
      .throwOnError();
    
    if (challenge.type === "puzzle") {
      const { data: puzzle } = await adminClient
        .from("puzzles")
        .select("*")
        .eq("id", challenge.puzzle_id)
        .single()
        .throwOnError();
      
      this.challenge = {
        ...challenge,
        puzzle,
        
        moves: puzzle.moves.split(" "),
        moveIndex: 1,
      }

      this.chess = new Chess(this.challenge.puzzle.fen);
      this.chess.makeMove(this.challenge.moves[0]);
      return this.challenge;
    
    } else {
      const { data: game } = await adminClient
        .from("games")
        .select("*")
        .eq("id", challenge.game_id)
        .single()
        .throwOnError();

      this.chess = new Chess();

      const moves = parseGamePng(game.pgn).slice(0, challenge.game_ply);
      
      moves.forEach(entry => {
        const moveResult = this.chess.makeMove(entry.move);
        if (!moveResult.success) throw new Error(`Invalid move (${entry.move}) for fen (${this.chess.getFen()})`);
      });
      
      this.attempt.moves.forEach(move => {
        const moveResult = this.chess.makeMove(move);
        if (!moveResult.success) throw new Error(`Invalid move (${move}) for fen (${this.chess.getFen()})`);
      });

      const analysis = await requestAnalysis({ fen: this.chess.getFen() });
      
      this.challenge = {
        ...challenge,
        game,
        
        moves,
        moveCount: this.attempt.moves.length,
        ratingChanges: [],

        currentScore: analysis.eval,
        bestMove: analysis.bestMove,
        mate: analysis.mate ? Number(analysis.mate) : null,
      }
      
      return this.challenge;
    }
  }

  async updateAttempt() {
    const rating = this.challenge.type === ChessChallenge.PUZZLE ? this.user.puzzle_rating : this.user.position_rating;

    const { data: attempt } = await adminClient
      .from("challenge_attempts")
      .update({
        moves: this.attempt.moves,
        status: this.attempt.status,
        solved: this.attempt.solved,
        rating_after: this.attempt.status === "completed" ? rating : null,
        completed_at: new Date().toISOString(),
        centipawn_losses: this.attempt.centipawn_losses,
      })
      .eq("id", this.attempt.id)
      .select()
      .single()
      .throwOnError();
    
    const ratingColumn = this.challenge.type === ChessChallenge.PUZZLE ? "puzzle_rating" : "position_rating";

    await adminClient
      .from("profiles")
      .update({
        [ratingColumn]: rating,
      })
      .eq("id", this.user.id)
      .throwOnError();
    
    return attempt;
  }

  async submitMove(move) {
    if (this.isLastMove) return null;

    let result;
    if (this.challenge.type === ChessChallenge.PUZZLE) {
      result = this.submitPuzzleMove(move);

    } else if (this.challenge.type === ChessChallenge.POSITION) {
      result = this.submitPositionMove(move);
    }
    
    return result;
  }

  submitPuzzleMove(move) {
    let curMoveResult, nextMoveResult, ratingChange;

    const moveUCI = this.chess.parseToUCINotation(move);
    const correct = this.evaluatePuzzleMove(moveUCI);

    if (correct) {
      curMoveResult = this.chess.makeMove(move);
      this.challenge.moveIndex++;
    }
    
    this.isLastMove = this.challenge.moveIndex >= this.challenge.moves.length;
    if (this.attempt.status === "active" && (this.isLastMove || !correct)) {
      this.attempt.status = "completed";
      this.attempt.solved = correct;
      
      ratingChange = this.getRatingChange(this.user.puzzle_rating, this.challenge.puzzle.rating, this.pass);
      this.user.puzzle_rating = correct
        ? Math.min(3400, this.user.puzzle_rating + ratingChange)
        : Math.max(0, this.user.puzzle_rating + ratingChange);
      this.updateAttempt();
    }

    if (correct && !this.isLastMove) {
      const nextMove = this.chess.parseChessMove(this.challenge.moves[this.challenge.moveIndex]);
      nextMoveResult = this.chess.makeMove(nextMove);
      this.challenge.moveIndex++;
    }
    
    return {
      type: ChessChallenge.PUZZLE,
      correct,
      solved: this.attempt.solved,
      status: this.attempt.status,
      curMoveResult,
      nextMoveResult,
      rating: this.user.puzzle_rating,
      ratingChange,
    };
  }

  async submitPositionMove(move) {
    let curMoveResult, nextMoveResult, ratingChange;
    let update = this.attempt.status === "active";
    const moveUCI = this.chess.parseToUCINotation(move);

    const isBest = this.chess.sameMove(move, this.challenge.bestMove);
    const analysis = isBest ?
      { eval: this.challenge.currentScore, mate: this.challenge.mate, bestMove: this.challenge.bestMove } :
      await this.evaluatePositionMove(move);
    const moveScore = analysis.eval;
    const moveMate = analysis.mate ? Number(analysis.mate) : null;
    const compare = this.compareEvals(this.challenge.currentScore, this.challenge.mate, moveScore, moveMate);
    
    const correct = Math.abs(compare.categoryDiff) < 2;
    const classification = compare.classification;

    if (correct) {
      curMoveResult = this.chess.makeMove(move);
      
      const ratingChange = this.getRatingChange(this.user.position_rating, this.challenge.game.average_elo, true, compare.normalizeDiff);
      this.challenge.ratingChanges.push(ratingChange);
      this.challenge.moveCount++;
    }

    if (this.attempt.status === "active") {
      this.attempt.moves.push(moveUCI);

      const loss = Math.round(Math.max(0, this.challenge.currentScore - moveScore) * 100);
      this.attempt.centipawn_losses.push(loss);
    }

    this.isLastMove = this.challenge.moveCount >= this.attempt.max_moves || (correct && curMoveResult.gameStatus !== GAME_STATUS.INPROGRESS);
    if (this.attempt.status === "active" && (this.isLastMove || !correct)) {
      this.attempt.status = "completed";
      this.attempt.solved = correct;
      
      const sum = this.challenge.ratingChanges.reduce((acc, value) => acc + value, 0);
      ratingChange = correct
        ? Math.round(sum / this.challenge.ratingChanges.length)
        : this.getRatingChange(this.user.position_rating, this.challenge.game.average_elo, false);
      
      this.user.position_rating = correct
        ? Math.min(3400, this.user.position_rating + ratingChange)
        : Math.max(0, this.user.position_rating + ratingChange);
    }

    if (correct && !this.isLastMove) {      
      const moveAnalysis = await requestAnalysis({ fen: this.chess.getFen() });
      const loss = Math.round(Math.max(0, moveScore - moveAnalysis.eval) * 100);
      const moveUCI = this.chess.parseToUCINotation(moveAnalysis.bestMove);

      nextMoveResult = this.chess.makeMove(moveAnalysis.bestMove);
      this.attempt.moves.push(moveUCI);
      this.attempt.centipawn_losses.push(loss);

      const analysis = await requestAnalysis({ fen: this.chess.getFen() });
      this.challenge.currentScore = analysis.eval;
      this.challenge.bestMove = analysis.bestMove;
      this.challenge.mate = analysis.mate ? Number(analysis.mate) : null;
    }

    if (update) this.updateAttempt();

    return {
      type: ChessChallenge.POSITION,
      correct,
      solved: this.attempt.solved,
      status: this.attempt.status,
      curMoveResult,
      nextMoveResult,
      rating: this.user.position_rating,
      ratingChanges: this.challenge.ratingChanges,
      ratingChange,
      classification,
    };
  }

  evaluatePuzzleMove(moveUCI) {
    return this.challenge.moves[this.challenge.moveIndex] === moveUCI;
  }

  async evaluatePositionMove(move) {
    return requestAnalysis({ 
      fen: this.chess.getFen(),
      moves: [ this.chess.parseToSANNotation(move) ],
    });
  }

  getRatingChange(playerRating, challengeRating, correct, normalizeDiff = null, k = 32) {
    const expected = 1 / (1 + 10 ** ((challengeRating - playerRating) / 400));
    let ratingChange = Math.round(k * ((correct ? 1 : 0) - expected));

    if (normalizeDiff) {
      const diff = Math.max(0, normalizeDiff);
      ratingChange *= Math.exp(-diff / 1.5);
      ratingChange = Math.round(ratingChange);
    }
    return ratingChange
  }

  compareEvals(prevScore, prevMate, curScore, curMate) {
    const categoryDiff = this.getEvalRange(curScore, curMate) - this.getEvalRange(prevScore, prevMate)
    return {
      categoryDiff: categoryDiff,
      normalizeDiff: this.normalizeEval(curScore, curMate) - this.normalizeEval(prevScore, prevMate),
      classification: this.getMoveClassification(this.expectedPointLoss(prevScore, curScore), categoryDiff),
    };
  }
  getMoveClassification(pointLoss, categoryDiff) {
    if (pointLoss <= 0) return "best";
    if (pointLoss <= 0.04) return "excellent";
    if (pointLoss <= 0.13) return "good";
    if (pointLoss <= 0.18 || categoryDiff === 0) return "inaccuracy";
    if (pointLoss <= 0.28) return "mistake";
    return "blunder";
  }

  expectedPointLoss(evalBefore, evalAfter) {
    // Convert evaluations to the player's perspective
    const sign = this.chess.activeColor === PIECE_COLOR.WHITE ? 1 : -1;

    evalBefore *= sign;
    evalAfter *= sign;

    // Convert pawn evaluation into expected score (0-1)
    const expectedScore = (centiPawn) => 1 / (1 + Math.exp(-1.2 * centiPawn));

    const before = expectedScore(evalBefore);
    const after = expectedScore(evalAfter);

    return Math.max(0, before - after);
  }

  normalizeEval(evalScore, mate = null) {
    if (mate !== null) {
      if (mate === 0) return 0;

      // Diminishing returns, 7 approaching 8
      return Math.sign(mate) * (7 + 1 / Math.abs(mate));
    }

    const sign = Math.sign(evalScore);
    const abs = Math.abs(evalScore);

    let score;
    if (abs < 0.5) { // Drawish: 0 -> 0.5
      score = abs * 4; // 0 -> 2
    } else if (abs < 1) { // Advantage: 0.5 -> 1
      score = 2 + (abs - 0.5) * 4; // 2 -> 4
    } else if (abs < 2) { // Winning: 1 -> 2
      score = 4 + (abs - 1) * 2; // 4 -> 6
    } else { // Hard Winning: 2+
      score = 6 + (1 - Math.exp(-(abs - 2) / 3)); // Diminishing returns, 6 approaching 7
    }
    return sign * score;
  }

  getEvalRange(score, mate) {
    if (mate < 0) return 0; // Black Mating
    else if (mate > 0) return 8; // White Mating
    else if (score > 2) return 7; // White Hard Winning
    else if (score > 1) return 6; // White Winning
    else if (score > 0.5) return 5; // White Advantage
    else if (score > -0.5) return 4; // Drawish
    else if (score > -1) return 3; // Black Advantage
    else if (score > -2) return 2; // Black Hard Winning
    else return 1; // Black Winning
  }
}
