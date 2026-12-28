import { create } from "zustand";

export type AuthViewType =
  | "choice"
  | "login"
  | "signup"
  | "forgot-password"
  | "otp";

interface AuthModalStore {
  isOpen: boolean;
  view: AuthViewType;
  redirectTo: string | null;
  openModal: (view?: AuthViewType, redirectTo?: string | null) => void;
  closeModal: () => void;
  continueSignup: () => void;
  setView: (view: AuthViewType) => void;
  consumeRedirect: () => string | null;
}

export const useAuthModalStore = create<AuthModalStore>((set, get) => ({
  isOpen: false,
  view: "choice",
  redirectTo: null,
  openModal: (view = "choice", redirectTo = null) =>
    set({ isOpen: true, view, redirectTo }),
  closeModal: () => set({ isOpen: false, redirectTo: null }),
  // Signup still needs OTP verification and setup before navigation.
  continueSignup: () => set({ isOpen: false }),
  setView: (view) => set({ view }),
  consumeRedirect: () => {
    const target = get().redirectTo;
    set({ redirectTo: null });
    return target;
  },
}));
