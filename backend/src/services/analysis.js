import { createRequire } from "node:module";
import Chess from "../../../Logicore/chess.js";
import { PIECE_COLOR } from "../../../Logicore/chess_constants.js";


const require = createRequire(import.meta.url);
const loadStockfish = require("stockfish");

// Quick fix a bug with stockfish where it replaces fetch during initialization with a non-callable object
// Long term solution would be to run stockfish in a separate worker thread/child process
const nativeFetch = globalThis.fetch;
const engine = loadStockfish("lite-single");
globalThis.fetch = nativeFetch;

engine.processCommand("uci");

let queue = Promise.resolve();

export async function requestAnalysis({ fen, moves }) {
  const chess = new Chess(fen);
  moves?.forEach(move => chess.makeMove(move));
  const analyzeFen = chess.getFen();

  const multiplier = chess.activeColor === PIECE_COLOR.WHITE ? 1 : -1;

  const result = queue
    .then(() => analyze(analyzeFen))
    .then(data => {
      data.centipawns = data.centipawns === null ? null : data.centipawns * multiplier;
      data.eval = data.eval === null ? null : data.eval * multiplier;
      data.mate = data.mate === null ? null : data.mate * multiplier;
      
      return data;
    });
  queue = result.catch(() => {});
  
  return result;
}

async function analyze(fen) {
  return new Promise((resolve) => {
    let latestEval = null;

    engine.listener = (line) => {
      try {
        if (line.includes("score")) {
          latestEval = line;
        }

        if (line.startsWith("bestmove")) {
          const bestMove = line.split(" ")[1];
          const cpMatch = latestEval?.match(/score cp (-?\d+)/);
          const mateMatch = latestEval?.match(/score mate (-?\d+)/);

          resolve({
            bestMove,
            centipawns: cpMatch ? Number(cpMatch[1]) : null,
            eval: cpMatch ? Number(cpMatch[1]) / 100 : null,
            mate: mateMatch ? Number(mateMatch[1]) : null,
            rawInfo: latestEval 
          });
        }
      
      } catch (err) {
        throw new Error(err.message || "Stockfish analysis failed");
      }
    }

    engine.processCommand(`position fen ${fen}`);
    engine.processCommand("go depth 12");
  });
}
