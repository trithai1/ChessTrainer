import { challengeManager } from "../managers/challengeManager";


export async function getCurrentChallenge(req, res) {
  const chessChallenge = await challengeManager.getCurrentChallenge(req.user.id);
  return res.status(201).send({ type, fen, moves });
}

export async function gotoNextChallenge(req, res) {
  const outputFoo = await challengeManager.gotoNextChallenge(req.user.id);

  if (!outputFoo) {
    return res.status(409).json({
      error: "Current challenge still in progress",
    });
  }

  return res.status(201).send({ type, fen, moves });
}

export async function submitMove(req, res) {
  const { data, error } = challengeManager.submitMove(req.user.id, req.body.move);
  if (error) return res.status(409).json({ error });
  
  return res.status(200).send({ data });
}
