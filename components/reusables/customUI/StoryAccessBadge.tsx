"use client";

import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

interface StoryAccessBadgeProps {
  onlyOnStorytime?: boolean;
  className?: string;
  compact?: boolean;
}

/**
 * Homepage / discovery access label.
 * Free stories: "Free to Read". Only on Storytime: distinct Premium crown.
 */
export function StoryAccessBadge({
  onlyOnStorytime = false,
  className,
  compact = false,
}: StoryAccessBadgeProps) {
  if (onlyOnStorytime) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1 rounded-md bg-complimentary-colour px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm",
          className,
        )}
        aria-label="Premium. Only on Storytime"
      >
        <span
          className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white/25"
          aria-hidden
        >
          <Crown className="h-2.5 w-2.5 fill-current" />
        </span>
        {!compact && <span>Premium</span>}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border border-[#C8E6C9] bg-[#E8F5E9] px-1.5 py-0.5 text-[10px] font-semibold text-[#1B5E20] shadow-sm",
        className,
      )}
      aria-label="Free to Read"
    >
      Free to Read
    </div>
  );
}
