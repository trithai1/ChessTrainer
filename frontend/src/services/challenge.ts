import { apiFetch } from "../lib/api";
import type { BoardSetup, SubmitMoveResponse } from "../types/challenge.ts";


export async function getCurrentChallenge(): Promise<BoardSetup | null> {
  const response = await apiFetch("/api/challenge/getCurrentChallenge");
  return response.json();
}

export async function gotoNextChallenge(): Promise<BoardSetup> {
  const response = await apiFetch("/api/challenge/gotoNextChallenge", { method: "POST" });
  return response.json();
}

export async function submitMove(move: string): Promise<SubmitMoveResponse> {
  const response = await apiFetch("/api/challenge/submitMove", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ move }),
  });

  return response.json();
}