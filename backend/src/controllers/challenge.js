import { challengeManager } from "../managers/challengeManager.js";


export async function getCurrentChallenge(req, res) {
  const challenge = await challengeManager.getCurrentChallenge(req.user.id);
  
  return res.status(200).json(challenge ? {
    type: challenge.type,
    status: challenge.attempt.status,
    solved: challenge.attempt.solved,
    fen: challenge.chess.initialFen,
    moves: challenge.chess.movesUCI,
  } : null);
}

export async function gotoNextChallenge(req, res) {
  const challenge = await challengeManager.gotoNextChallenge(req.user.id);

  if (!challenge) {
    return res.status(409).json({
      error: "Current challenge still in progress",
    });
  }
  
  return res.status(201).json({
    type: challenge.type,
    status: challenge.attempt.status,
    solved: challenge.attempt.solved,
    fen: challenge.chess.initialFen,
    moves: challenge.chess.movesUCI,
  });
}

export async function submitMove(req, res) {
  const { data, error } = await challengeManager.submitMove(req.user.id, req.body.move);
  if (error) return res.status(409).json({ error });

  return res.status(200).json({ result: data });
}
