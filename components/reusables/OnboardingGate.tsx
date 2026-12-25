"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isNativeAndroid } from "@/lib/platform";

/**
 * First-run intro is native-only. Website visitors land on the homepage
 * catalogue without a login/signup or onboarding redirect (A1-02, A1-10).
 */
export function OnboardingGate() {
  const router = useRouter();

  useEffect(() => {
    if (!isNativeAndroid()) return;

    const onboardingCompleted = localStorage.getItem("storyTimeOnboarding");
    if (!onboardingCompleted || onboardingCompleted === "false") {
      router.push("/auth/onboarding");
    }
  }, [router]);

  return null;
}
