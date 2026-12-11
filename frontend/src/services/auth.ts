import { supabase } from "../lib/supabase";

export async function register(email: string, password: string) {
  return supabase.auth.signUp({ email, password });
}

export async function login(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function loginWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin }
  });
}

export async function logout() {
  return supabase.auth.signOut();
}

export async function resetPassword(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/update-password`
  });
}

export async function updatePassword(password: string) {
  return supabase.auth.updateUser({ password });
}
