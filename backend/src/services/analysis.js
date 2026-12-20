import { createRequire } from "node:module";
import Chess from "../../../Logicore/chess.js";


const require = createRequire(import.meta.url);
const loadStockfish = require("stockfish");

export async function requestAnalysis({ fen, moves }) {
  let analyzeFen = fen;
  if (moves) {
    const chess = new Chess(fen);
    moves.forEach(move => chess.makeMove(move));
    analyzeFen = chess.getFen();
  }
  
  try {
    const result = await new Promise((resolve, reject) => {
      let latestEval = null;

      const engine = loadStockfish("lite-single", (line) => {
        if (line.includes("score")) {
          latestEval = line;
        }

        if (line.startsWith("bestmove")) {
          const bestMove = line.split(" ")[1];
          const cpMatch = latestEval?.match(/score cp (-?\d+)/);
          const mateMatch = latestEval?.match(/score mate (-?\d+)/);

          engine.terminate();
          resolve({
            bestMove,
            centipawns: cpMatch ? Number(cpMatch[1]) : null,
            eval: cpMatch ? Number(cpMatch[1]) / 100 : null,
            mate: mateMatch ? Number(mateMatch[1]) : null,
            rawInfo: latestEval 
          });
        }
      });

      engine.processCommand("uci");
      engine.processCommand(`position fen ${analyzeFen}`);
      engine.processCommand("go depth 12");
    });

    return res.json(result);

  } catch (err) {
    return res.status(500).json({ error: err.message || "Stockfish analysis failed" });
  }
}
