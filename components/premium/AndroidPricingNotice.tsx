"use client";

/**
 * AndroidPricingNotice - the Google Play "Reader App" compliant pricing
 * screen. Per Play policy, an app that doesn't use Google Play Billing
 * must NOT show in-app prices or "Subscribe" buttons that lead outside
 * the app. Instead, we tell the user the subscription is available on
 * the web, and provide a copyable URL they can paste in a browser.
 *
 * Strict rules this component follows:
 *   - No price numbers, no plan tier list, no "Subscribe" button
 *   - No tappable link that opens a URL from inside the app
 *   - URL is shown as selectable/copyable text with a "Copy link" button
 *   - mailto: link is acceptable
 *   - Logged-in users with an existing web subscription still see their
 *     premium content via the server-side gate on `PremiumExclusiveReadGate`,
 *     so this screen does not block them.
 */

import { Mail, Copy, Check, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { showToast } from "@/lib/showNotification";

const WEB_PRICING_URL = "https://storytime.ng/pricing";
const SUPPORT_EMAIL = "support@storytime.ng";

export function AndroidPricingNotice() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(WEB_PRICING_URL);
      setCopied(true);
      showToast({
        type: "success",
        message:
          "Link copied. Open it in your phone or computer browser to subscribe.",
        duration: 3500,
      });
      // Reset the icon after a moment so the button can be re-used.
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        type: "error",
        message:
          "Couldn't copy automatically. Long-press the link above to copy it.",
        duration: 4000,
      });
    }
  };

  return (
    <div className="flex flex-col justify-center items-center bg-gradient-to-b to-background px-6 py-12 min-h-[80vh] from-accent-shade-1">
      <div className="space-y-8 w-full max-w-md text-center">
        <div className="flex justify-center items-center bg-primary/10 mx-auto rounded-full w-16 h-16">
          <Smartphone className="w-8 h-8 text-primary" />
        </div>

        <div className="space-y-3">
          <h1 className="font-bold text-2xl tracking-tight">
            StoryTime Premium
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Premium subscriptions are managed on our website. Copy the link
            below, open it in your phone or computer browser to view plans and
            subscribe - once you do, your account will unlock premium stories in
            this app automatically.
          </p>
        </div>

        {/* Copyable URL block - text is selectable, plus an explicit
            "Copy link" button for one-tap copy. NO anchor with href, NO
            button that opens the URL inside the app (Play policy). */}
        <div className="bg-background px-4 py-3 border border-border rounded-xl text-left">
          <p className="mb-1 text-muted-foreground text-xs uppercase tracking-wide">
            Subscription website
          </p>
          <p
            // user-select: text - long-press works in WebView
            className="font-mono text-sm break-all select-text"
          >
            {WEB_PRICING_URL}
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex justify-center items-center gap-2 bg-primary hover:opacity-90 mt-3 px-4 py-2.5 rounded-lg w-full font-medium text-primary-foreground text-sm active:scale-[0.99] transition"
            aria-label="Copy subscription link"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy link
              </>
            )}
          </button>
        </div>

        <div className="space-y-3">
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=StoryTime%20Premium%20access`}
            className="inline-flex justify-center items-center gap-2 bg-background hover:bg-accent px-5 py-3 border border-border rounded-xl w-full font-medium text-foreground text-base transition"
          >
            <Mail className="w-4 h-4" />
            Contact support
          </a>
        </div>

        <div className="flex items-start gap-3 bg-muted/40 px-4 py-3 rounded-lg text-muted-foreground text-xs text-left">
          <ShieldCheck className="mt-0.5 w-4 h-4 text-primary shrink-0" />
          <p>
            Already subscribed on the web? Sign in with the same email - premium
            content will unlock in this app right away.
          </p>
        </div>
      </div>
    </div>
  );
}

export default AndroidPricingNotice;
