"use client";

/**
 * PlayBillingPlans - plan cards for the Play Billing flow. This is the
 * "Approach 1" branch that activates when the backend (or the build-time
 * reveal date) flips billing mode to "playbilling".
 *
 * For now this is a stub that renders a "coming soon" notice. Wiring the
 * actual `@capacitor-community/in-app-purchases` plugin, Google Play
 * product SKUs, and the receipt-verification webhook is a separate
 * task - the toggle architecture is in place; only the payment
 * provider call inside the Subscribe button needs to be swapped in.
 */

import { CreditCard, Lock } from "lucide-react";

export function PlayBillingPlans() {
  return (
    <div className="flex flex-col justify-center items-center bg-gradient-to-b to-background px-6 py-12 min-h-[80vh] from-accent-shade-1">
      <div className="space-y-8 w-full max-w-md text-center">
        <div className="flex justify-center items-center bg-primary/10 mx-auto rounded-full w-16 h-16">
          <CreditCard className="w-8 h-8 text-primary" />
        </div>

        <div className="space-y-3">
          <h1 className="font-bold text-2xl tracking-tight">Go Premium</h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Plans and in-app purchase are coming soon to this device. We&apos;ll
            let you know as soon as subscriptions are available here.
          </p>
        </div>

        <div className="flex items-start gap-3 bg-muted/40 px-4 py-3 rounded-lg text-muted-foreground text-xs text-left">
          <Lock className="mt-0.5 w-4 h-4 text-primary shrink-0" />
          <p>
            Subscriptions on this device are billed through Google Play and will
            follow Play Store pricing.
          </p>
        </div>
      </div>
    </div>
  );
}

export default PlayBillingPlans;
