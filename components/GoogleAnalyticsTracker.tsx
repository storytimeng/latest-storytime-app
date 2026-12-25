"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { IS_ANDROID } from "@/lib/platform";

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

function GoogleAnalyticsTrackerInner({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (IS_ANDROID || !gaId || typeof window === "undefined") return;
    if (typeof window.gtag !== "function") return;

    const qs = searchParams?.toString();
    const pagePath = qs ? `${pathname}?${qs}` : pathname;
    window.gtag("config", gaId, {
      page_path: pagePath,
    });
  }, [gaId, pathname, searchParams]);

  return null;
}

export function GoogleAnalyticsTracker({ gaId }: { gaId: string }) {
  if (IS_ANDROID || !gaId) return null;
  return (
    <Suspense fallback={null}>
      <GoogleAnalyticsTrackerInner gaId={gaId} />
    </Suspense>
  );
}
