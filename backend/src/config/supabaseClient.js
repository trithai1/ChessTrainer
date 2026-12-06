import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);
supabase.auth.signInWithPasskey({
  email: process.env.SUPABASE_USERNAME,
  password: process.env.SUPABASE_PASSWORD,
});

const url = process.env.SUPABASE_URL;

// Privileged client - bypasses RLS
export const adminClient = createClient(
  url, process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

// User-scoped client - respects RLS
export function createUserClient(token) {
  return createClient(
    url, process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}`}},
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}
