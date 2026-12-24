"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  List,
  Heart,
  MessageCircle,
} from "lucide-react";
import { Magnetik_Medium } from "@/lib/font";
import { cn } from "@/lib/utils";
import {
  READER_THEME_STYLES,
  type ReaderTheme,
} from "@/src/hooks/useReaderSettings";

interface NavigationBarProps {
  currentIndex: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
  isVisible: boolean;
  partLabel?: string;
  onOpenChapters?: () => void;
  isLiked?: boolean;
  likeCount?: number;
  onToggleLike?: () => void;
  commentCount?: number;
  onJumpToComments?: () => void;
  readerTheme?: ReaderTheme;
}

/**
 * Pure Read-mode bottom bar — NO audio transport controls here.
 * Audio playback lives exclusively in StoryAudioBar (Listen mode).
 */
export const NavigationBar = React.memo(
  ({
    currentIndex,
    total,
    onPrevious,
    onNext,
    isVisible,
    partLabel = "Chapter",
    onOpenChapters,
    isLiked = false,
    likeCount = 0,
    onToggleLike,
    commentCount = 0,
    onJumpToComments,
    readerTheme = "paper",
  }: NavigationBarProps) => {
    const themeStyle = READER_THEME_STYLES[readerTheme];
    const hasPrev = currentIndex > 0;
    const hasNext = currentIndex < total - 1;

    return (
      <nav
        aria-label="Reading navigation"
        className={cn(
          "fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl backdrop-blur-md z-40 transition-transform duration-300 ease-in-out border-t shadow-lg",
          themeStyle.headerClass,
          themeStyle.borderClass,
          isVisible ? "translate-y-0" : "translate-y-full pointer-events-none",
        )}
      >
        <div className="flex items-center justify-between px-3 md:px-6 h-14 gap-1">
          {/* Previous Chapter */}
          <button
            type="button"
            onClick={onPrevious}
            disabled={!hasPrev}
            aria-label={`Previous ${partLabel.toLowerCase()}`}
            className={cn(
              "flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs transition-colors",
              Magnetik_Medium.className,
              hasPrev
                ? "hover:bg-black/10"
                : "opacity-30 cursor-not-allowed",
            )}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          {/* Center quick actions: Chapters, Like, Comments */}
          <div className="flex items-center gap-1 sm:gap-2">
            {total > 1 && onOpenChapters && (
              <button
                type="button"
                onClick={onOpenChapters}
                aria-label="Open chapter list"
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs hover:bg-black/10 transition-colors",
                  Magnetik_Medium.className,
                )}
              >
                <List className="w-4 h-4" />
                <span>
                  {currentIndex + 1}/{total}
                </span>
              </button>
            )}

            {onToggleLike && (
              <button
                type="button"
                onClick={onToggleLike}
                aria-label={isLiked ? "Unlike story" : "Like story"}
                className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs hover:bg-black/10 transition-colors"
              >
                <Heart
                  className={cn(
                    "w-4 h-4",
                    isLiked ? "fill-red-500 text-red-500" : "",
                  )}
                />
                <span className="tabular-nums">{likeCount}</span>
              </button>
            )}

            {onJumpToComments && (
              <button
                type="button"
                onClick={onJumpToComments}
                aria-label="Jump to comments"
                className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs hover:bg-black/10 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="tabular-nums">{commentCount}</span>
              </button>
            )}
          </div>

          {/* Next Chapter */}
          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            aria-label={`Next ${partLabel.toLowerCase()}`}
            className={cn(
              "flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs transition-colors",
              Magnetik_Medium.className,
              hasNext
                ? "hover:bg-black/10 text-complimentary-colour"
                : "opacity-30 cursor-not-allowed",
            )}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </nav>
    );
  },
);

NavigationBar.displayName = "NavigationBar";
