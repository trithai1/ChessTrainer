import { createRequire } from "node:module";
import Chess from "../../../Logicore/chess.js";


const require = createRequire(import.meta.url);
const loadStockfish = require("stockfish");

// Quick fix a bug with stockfish where it replaces fetch during initialization with a non-callable object
// Long term solution would be to run stockfish in a separate worker thread/child process
const nativeFetch = globalThis.fetch;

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

      globalThis.fetch = nativeFetch;

      engine.processCommand("uci");
      engine.processCommand(`position fen ${analyzeFen}`);
      engine.processCommand("go depth 12");
    });

    return result;

  } catch (err) {
    throw new Error(err.message || "Stockfish analysis failed");
  }
}
