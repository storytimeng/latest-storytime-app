"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import { prepareAuthSession } from "@/src/lib/authSession";
import {
  authDestination,
  guestFallback,
  isAuthRestrictedPath,
} from "@/src/lib/routeAccess";
export {
  isAuthRestrictedPath,
  AUTH_RESTRICTED_PATHS,
} from "@/src/lib/routeAccess";

export function useAuthGate(route?: string) {
  const pathname = usePathname();
  const path = route ?? pathname;
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const open = useAuthModalStore((s) => s.openModal);
  const [allowed, setAllowed] = useState<{ path: string; token?: string }>();
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const valid = await prepareAuthSession().catch(() => null);
      if (cancelled) return;
      if (!valid && isAuthRestrictedPath(path, !navigator.onLine)) {
        open(
          "choice",
          authDestination(window.location.href, window.location.origin),
        );
        router.replace(guestFallback(path));
        return;
      }
      setAllowed({ path, token: useAuthStore.getState().token });
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, [path, token, open, router]);
  useEffect(() => {
    const intercept = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      )
        return;
      if (useAuthStore.getState().isAuthenticated()) return;
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest("[data-auth-modal],[data-auth-allow]")
      )
        return;
      const link = target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        !isAuthRestrictedPath(url.pathname + url.search, !navigator.onLine)
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      open("choice", authDestination(url.href, window.location.origin));
    };
    document.addEventListener("click", intercept, true);
    return () => document.removeEventListener("click", intercept, true);
  }, [open]);
  return (
    !isAuthRestrictedPath(path) ||
    (allowed?.path === path && allowed.token === token)
  );
}
