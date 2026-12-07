import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";


type AuthState = {
  user: User | null;
  session: Session | null;
  loading: boolean;
};

export const useAuthStore = create<AuthState>()(() => ({
  user: null,
  session: null,
  loading: true,
}));

supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.setState({
    session,
    user: session?.user ?? null,
    loading: false,
  });
});
