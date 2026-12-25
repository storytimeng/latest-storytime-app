import type { Metadata } from "next";
import HomePage from "./(tabs)/home/page";
import { OnboardingGate } from "@/components/reusables/OnboardingGate";
import { APP_CONFIG } from "@/config/app";
import { IS_ANDROID } from "@/lib/platform";

export const metadata: Metadata = IS_ANDROID
  ? { title: "Storytime" }
  : {
      alternates: {
        canonical: APP_CONFIG.url,
      },
    };

export default function AuthPage() {
  return (
    <>
      <OnboardingGate />
      <HomePage />
    </>
  );
}
