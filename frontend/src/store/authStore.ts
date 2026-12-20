import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types/profile";
import { getProfile } from "../services/profile";


type AuthState = {
  user: User | null;
  session: Session | null;
  loading: boolean;

  profile: Profile | null;
  profileLoading: boolean;
  profileError: boolean;
  setProfile: (profile: Profile | null) => void;
  fetchProfile: () => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  session: null,
  loading: true,

  profile: null,
  profileLoading: true,
  profileError: false,
  
  setProfile: (profile) => set({ profile, profileLoading: false, profileError: false }),
  
  fetchProfile: async () => {
    set({ profileLoading: true, profileError: false });

    try {
      const profile = await getProfile();
      set({ profile });
    
    } catch {
      set({ profileError: true });
    
    } finally {
      set({ profileLoading: false });
    }
  },
}));

supabase.auth.onAuthStateChange((_event, session) => {
  useAuthStore.setState({
    session,
    user: session?.user ?? null,
    loading: false,
  });
});
