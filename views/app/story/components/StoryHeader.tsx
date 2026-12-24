"use client";

import React from "react";
import { Link } from "@/components/AppLink";
import {
  ArrowLeft,
  MoreVertical,
  BookOpen,
  Headphones,
  Lock,
  ChevronDown,
  Bookmark,
  Share2,
  Flag,
  Info,
  Type,
} from "lucide-react";
import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@heroui/dropdown";
import { Magnetik_Bold, Magnetik_Medium } from "@/lib/font";
import { cn } from "@/lib/utils";
import {
  READER_THEME_STYLES,
  type ReaderTheme,
} from "@/src/hooks/useReaderSettings";

export type StoryReadingMode = "read" | "listen";

interface StoryHeaderProps {
  storyId: string;
  currentTitle: string;
  storyTitle: string;
  isVisible: boolean;
  isOffline?: boolean;
  hasNavigation?: boolean;
  onOpenChapters?: () => void;
  readingMode?: StoryReadingMode;
  onReadingModeChange?: (mode: StoryReadingMode) => void;
  listenLocked?: boolean;
  onListenLocked?: () => void;
  onOpenSettings?: () => void;
  readerTheme?: ReaderTheme;
  readProgressPercent?: number;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  onOpenDetails?: () => void;
}

export const StoryHeader = React.memo(
  ({
    storyId,
    currentTitle,
    storyTitle,
    isVisible,
    isOffline = false,
    hasNavigation = false,
    onOpenChapters,
    readingMode = "read",
    onReadingModeChange,
    listenLocked = false,
    onListenLocked,
    onOpenSettings,
    readerTheme = "paper",
    readProgressPercent = 0,
    isBookmarked = false,
    onToggleBookmark,
    onShare,
    onReport,
    onOpenDetails,
  }: StoryHeaderProps) => {
    const themeStyle = READER_THEME_STYLES[readerTheme];

    return (
      <header
        className={cn(
          "fixed left-1/2 -translate-x-1/2 w-full max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl backdrop-blur-md z-50 transition-transform duration-300 border-b",
          isOffline ? "top-10" : "top-0",
          themeStyle.headerClass,
          themeStyle.borderClass,
          isVisible ? "translate-y-0" : "-translate-y-full",
        )}
      >
        <div className="flex items-center gap-2 px-3 md:px-6 lg:px-8 h-14">
          <Link
            href={`/story/${storyId}`}
            aria-label="Back to story details"
            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-black/10 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          {/* Tappable Chapter Title (opens Table of Contents drawer) */}
          {hasNavigation && onOpenChapters ? (
            <button
              type="button"
              onClick={onOpenChapters}
              aria-label="Open chapter list"
              className="flex-1 min-w-0 flex items-center gap-1 text-left py-1 px-1.5 rounded-lg hover:bg-black/5 transition-colors"
            >
              <span
                className={cn(
                  "text-sm md:text-base truncate",
                  Magnetik_Bold.className,
                )}
              >
                {currentTitle || storyTitle}
              </span>
              <ChevronDown className="w-4 h-4 shrink-0 opacity-70" />
            </button>
          ) : (
            <h1
              className={cn(
                "flex-1 min-w-0 text-sm md:text-base truncate px-1",
                Magnetik_Bold.className,
              )}
            >
              {currentTitle || storyTitle}
            </h1>
          )}

          {/* Read / Listen compact toggle */}
          {onReadingModeChange && (
            <div className="flex items-center gap-0.5 rounded-full bg-black/10 p-0.5 shrink-0">
              <button
                type="button"
                aria-label="Read mode"
                aria-pressed={readingMode === "read"}
                onClick={() => onReadingModeChange("read")}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-full text-[11px] transition-colors",
                  Magnetik_Medium.className,
                  readingMode === "read"
                    ? "bg-primary-colour text-white shadow-sm"
                    : "opacity-75 hover:opacity-100",
                )}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Read</span>
              </button>
              <button
                type="button"
                aria-label="Listen mode"
                aria-pressed={readingMode === "listen"}
                onClick={() => {
                  if (listenLocked) {
                    onListenLocked?.();
                    return;
                  }
                  onReadingModeChange("listen");
                }}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-full text-[11px] transition-colors",
                  Magnetik_Medium.className,
                  readingMode === "listen"
                    ? "bg-complimentary-colour text-white shadow-sm"
                    : "opacity-75 hover:opacity-100",
                )}
              >
                {listenLocked ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <Headphones className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Listen</span>
              </button>
            </div>
          )}

          {/* Aa Reading Settings */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Reading font and theme settings"
              className={cn(
                "flex items-center justify-center w-9 h-9 rounded-full hover:bg-black/10 transition-colors shrink-0 text-sm",
                Magnetik_Bold.className,
              )}
            >
              Aa
            </button>
          )}

          {/* 3-dot Menu */}
          <Dropdown>
            <DropdownTrigger>
              <button
                type="button"
                aria-label="More reading options"
                className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-black/10 transition-colors shrink-0"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </DropdownTrigger>
            <DropdownMenu aria-label="Reading options">
              {onToggleBookmark ? (
                <DropdownItem
                  key="bookmark"
                  startContent={<Bookmark className="w-4 h-4" />}
                  onPress={onToggleBookmark}
                >
                  {isBookmarked ? "Remove from Library" : "Add to Library"}
                </DropdownItem>
              ) : null}
              {onOpenSettings ? (
                <DropdownItem
                  key="appearance"
                  startContent={<Type className="w-4 h-4" />}
                  onPress={onOpenSettings}
                >
                  Text &amp; theme settings
                </DropdownItem>
              ) : null}
              {onReadingModeChange && !isOffline ? (
                <DropdownItem
                  key="listen"
                  startContent={<Headphones className="w-4 h-4" />}
                  onPress={() => {
                    if (readingMode === "listen") {
                      onReadingModeChange("read");
                    } else if (listenLocked) {
                      onListenLocked?.();
                    } else {
                      onReadingModeChange("listen");
                    }
                  }}
                >
                  {readingMode === "listen"
                    ? "Switch to Read mode"
                    : "Listen to this chapter"}
                </DropdownItem>
              ) : null}
              {onShare ? (
                <DropdownItem
                  key="share"
                  startContent={<Share2 className="w-4 h-4" />}
                  onPress={onShare}
                >
                  Share
                </DropdownItem>
              ) : null}
              {onOpenDetails ? (
                <DropdownItem
                  key="details"
                  startContent={<Info className="w-4 h-4" />}
                  onPress={onOpenDetails}
                >
                  Story details
                </DropdownItem>
              ) : null}
              {onReport ? (
                <DropdownItem
                  key="report"
                  color="danger"
                  className="text-danger"
                  startContent={<Flag className="w-4 h-4" />}
                  onPress={onReport}
                >
                  Report story
                </DropdownItem>
              ) : null}
            </DropdownMenu>
          </Dropdown>
        </div>

        {/* Thin reading progress bar */}
        <div className="h-[2px] w-full bg-black/5 overflow-hidden">
          <div
            className="h-full bg-complimentary-colour transition-all duration-150"
            style={{
              width: `${Math.min(100, Math.max(0, readProgressPercent))}%`,
            }}
          />
        </div>
      </header>
    );
  },
);

StoryHeader.displayName = "StoryHeader";
