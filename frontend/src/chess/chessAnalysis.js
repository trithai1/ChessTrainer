import { apiFetch } from "../lib/api.ts";


export default class ChessAnalysis {
  constructor() { }

  async requestAnalysis({ fen, input }) {
    if (Array.isArray(input)) {
      input = input.map((move, idx) => `${idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ${move}` : move}`)
        .join(" ");
    }

    try {
      const response = await apiFetch("/api/analysis", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fen, input }),
      });

      return response.json();
    
    } catch (err) {
      console.error(err);
      return null;
    }
  }
}