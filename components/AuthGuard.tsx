"use client";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useAuthGate } from "@/src/hooks/useAuthGate";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  // Only the static reader shares a pathname with a public page.
  const path = usePathname();
  if (path === "/story" || path === "/story/") {
    return (
      <Suspense fallback={null}>
        <StoryGuard>{children}</StoryGuard>
      </Suspense>
    );
  }
  return <RouteGuard>{children}</RouteGuard>;
}

function StoryGuard({ children }: { children: React.ReactNode }) {
  const query = useSearchParams();
  return (
    <RouteGuard route={"/story?" + query.toString()}>{children}</RouteGuard>
  );
}

function RouteGuard({
  children,
  route,
}: {
  children: React.ReactNode;
  route?: string;
}) {
  const allowed = useAuthGate(route);
  return allowed ? (
    children
  ) : (
    <div className="min-h-screen bg-accent-shade-1" aria-busy="true" />
  );
}
