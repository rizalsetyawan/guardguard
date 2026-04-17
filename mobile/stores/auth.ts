import { create } from "zustand";

// ============================================================
// Auth Store — Zustand
// User profile & session state
// ============================================================

interface UserProfile {
  id: string;
  username: string;
  kota?: string;
  guard_points: number;
  badges: string[];
  streak_days: number;
}

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  setUser: (user: UserProfile) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;
  updatePoints: (delta: number) => void;
  addBadge: (badge: string) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  isAuthenticated: false,

  setUser: (user) => set({ user, isAuthenticated: true }),

  clearUser: () => set({ user: null, isAuthenticated: false }),

  setLoading: (loading) => set({ isLoading: loading }),

  updatePoints: (delta) => {
    const user = get().user;
    if (user) {
      set({ user: { ...user, guard_points: user.guard_points + delta } });
    }
  },

  addBadge: (badge) => {
    const user = get().user;
    if (user && !user.badges.includes(badge)) {
      set({ user: { ...user, badges: [...user.badges, badge] } });
    }
  },
}));
