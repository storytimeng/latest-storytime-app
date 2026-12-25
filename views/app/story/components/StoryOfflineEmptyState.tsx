"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import PageHeader from "@/components/reusables/customUI/pageHeader";
import { Link } from "@/components/AppLink";
import { Magnetik_Medium } from "@/lib/font";

interface StoryOfflineEmptyStateProps {
  /**
   * Where the back button should take the user when they dismiss this
   * state. Read mode and details mode want different landing spots,
   * so callers have to opt in explicitly.
   */
  backLink: string;
  /**
   * Optional override of the headline copy. The default covers the
   * common case: server is unreachable AND the story isn't on the
   * device. Callers can pass a shorter copy if they only need to
   * cover the "no record at all" branch.
   */
  title?: string;
  /** Optional override of the secondary line of helper text. */
  hint?: string;
  /** Optional retry handler so failed/slow network requests can be retried cleanly. */
  onRetry?: () => void;
  /** Optional retrying indicator. */
  isRetrying?: boolean;
}

export function StoryOfflineEmptyState({
  backLink,
  title,
  hint,
  onRetry,
  isRetrying = false,
}: StoryOfflineEmptyStateProps) {
  return (
    <div className="min-h-screen bg-accent-shade-1">
      <PageHeader backLink={backLink} showBackButton />
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 max-w-md mx-auto">
        <WifiOff size={32} className="text-primary/30" />
        <p className="text-center text-primary">
          {title ??
            "Couldn't reach the server, and this story isn't downloaded yet."}
        </p>
        <p className="text-center text-sm text-primary/50">
          {hint ??
            "Check your connection and try again, or download stories for offline reading."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className={`inline-flex items-center gap-2 rounded-full bg-complimentary-colour text-white px-5 py-2.5 text-xs hover:opacity-95 disabled:opacity-60 transition-opacity ${Magnetik_Medium.className}`}
            >
              <RefreshCw
                size={14}
                className={isRetrying ? "animate-spin" : ""}
              />
              <span>{isRetrying ? "Retrying..." : "Try Again"}</span>
            </button>
          )}
          <Link
            href={backLink}
            className={`inline-flex items-center rounded-full border border-light-grey-2 bg-white text-primary-colour px-5 py-2.5 text-xs hover:border-complimentary-colour transition-colors ${Magnetik_Medium.className}`}
          >
            Back to stories
          </Link>
        </div>
      </div>
    </div>
  );
}
