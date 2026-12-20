import { createClient } from "@supabase/supabase-js";

// Quick fix a bug with stockfish where it replaces fetch during initialization with a non-callable object
// Long term solution would be to run stockfish in a separate worker thread/child process
const nativeFetch = globalThis.fetch.bind(globalThis);

const url = process.env.SUPABASE_URL;

// Privileged client - bypasses RLS
export const adminClient = createClient(
  url, process.env.SUPABASE_SECRET_KEY,
  {
    global: { fetch: nativeFetch },
    auth: { persistSession: false, autoRefreshToken: false }
  },
);

// User-scoped client - respects RLS
export function createUserClient(token) {
  return createClient(
    url, process.env.SUPABASE_KEY,
    {
      global: {
        fetch: nativeFetch,
        headers: { Authorization: `Bearer ${token}`}
      },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}
