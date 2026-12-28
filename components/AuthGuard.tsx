"use client";
import { useAuthGate } from "@/src/hooks/useAuthGate";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const allowed = useAuthGate();
  return allowed ? (
    children
  ) : (
    <div className="min-h-screen bg-accent-shade-1" aria-busy="true" />
  );
}
