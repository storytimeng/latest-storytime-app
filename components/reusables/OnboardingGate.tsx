"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function OnboardingGate() {
  const router = useRouter();

  useEffect(() => {
    const done = document.cookie.split(/;\s*/).includes("storyTimeOnboarding=true");
    router.replace(done ? "/home" : "/auth/onboarding");
  }, [router]);

  return null;
}
