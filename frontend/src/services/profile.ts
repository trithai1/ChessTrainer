import type { Profile } from "../types/profile";
import { apiFetch } from "../lib/api";


export async function getProfile(): Promise<Profile | null> {
  const response = await apiFetch("/api/profiles/me");
  return response.json();
}

export async function createProfile(username: string): Promise<Profile> {
  const response = await apiFetch("/api/profiles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });

  return response.json();
}
