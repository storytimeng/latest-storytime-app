"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import useSWR from "swr";
import { Link } from "@/components/AppLink";
import {
  Bookmark,
  Heart,
  History,
  HardDrive,
  Trash2,
  Crown,
  BookOpen,
  ChevronRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { OfflineAwareStoryCard } from "@/components/reusables";
import { StoryCoverImage } from "@/components/reusables/customUI";
import { useReadingHistory } from "@/src/hooks/useReadingHistory";
import { useOfflineStories } from "@/src/hooks/useOfflineStories";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";
import { useApiUserStats } from "@/src/hooks/useApiUserStats";
import { formatBytes } from "@/lib/offline/db";
import { usersControllerGetAllReadingProgress } from "@/src/client/sdk.gen";
import { useSearchParams } from "next/navigation";
import { useOnlineStatus } from "@/src/hooks/useOnlineStatus";
import { useAuthGate } from "@/src/hooks/useAuthGate";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { StoryGridSkeleton } from "@/components/skeletons/AppSkeletons";
import { Skeleton } from "@heroui/skeleton";
import { SponsoredCard } from "@/components/reusables/SponsoredCard";
import { FollowedAuthors } from "@/components/reusables/AuthorFollowing";
import { WorkspaceReminderBar } from "@/components/reusables/WorkspaceReminderBar";

type LibraryTab = "saved" | "history" | "liked" | "downloads";

function resolveTabParam(tabParam: string | null): LibraryTab {
  const normalized = tabParam?.trim().toLowerCase();
  if (normalized === "downloads") return "downloads";
  if (normalized === "liked") return "liked";
  if (normalized === "saved" || normalized === "bookmarks") return "saved";
  if (normalized === "history" || normalized === "library") return "history";
  return "saved";
}

const NewLibraryView = () => {
  useAuthGate(true);
  const isOnline = useOnlineStatus();
  const { isPremium } = usePremiumFeatures();
  const { stats } = useApiUserStats();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<LibraryTab>(() =>
    resolveTabParam(tabParam),
  );
  const [page, setPage] = useState(1);
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(resolveTabParam(tabParam));
  }, [tabParam]);

  // Reading history (used for History tab + Continue Reading banner)
  const {
    history,
    isLoading: isLoadingHistory,
    totalPages,
    error: historyError,
    mutate: mutateHistory,
  } = useReadingHistory(page, 20);

  // Reading progress map
  const { data: progressData, isLoading: loadingProgress, error: progressError, mutate: retryProgress } = useSWR(
    isOnline ? "/users/reading-progress?limit=100&resume=1" : null,
    async () => {
      const response = await usersControllerGetAllReadingProgress({
        query: { page: 1, limit: 100 },
      });
      if (response.error || !response.data) throw new Error("Unable to load reading progress");
      const raw = response.data as any;
      const list =
        raw?.data?.progress ??
        raw?.progress ??
        (Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : []);
      const map: Record<string, number> = {};
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item?.storyId && item?.percentageRead !== undefined) {
            map[item.storyId] = Number(item.percentageRead) || 0;
          }
        }
      }
      const latest = Array.isArray(list) ? list.find(item => item?.story?.id && !item.story.deletedAt && !item.story.isSuspended && Number(item.percentageRead) < 95) : null;
      return { map, latest };
    },
    { revalidateOnFocus: false },
  );

  const readingProgress: Record<string, number> = progressData?.map ?? {};

  // Saved / bookmarked stories (separate from Likes & History!)
  const {
    data: savedStoriesData = [],
    isLoading: isLoadingSaved,
    error: savedError,
    mutate: mutateSaved,
  } = useSWR<any[]>(
    activeTab === "saved" && isOnline ? "/stories/saved-library" : null,
    async () => {
      const token = await ensureValidToken();
      if (!token) return [];
      const res = await fetch(
        `${getApiBaseUrl()}/stories/saved-library?page=1&limit=50`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        throw new Error("Could not load saved stories");
      }
      const json = await res.json();
      const stories = json?.data?.stories ?? json?.stories ?? [];
      return Array.isArray(stories) ? stories : [];
    },
    { revalidateOnFocus: false },
  );

  // Liked stories
  const {
    data: likedStoriesData = [],
    isLoading: isLoadingLiked,
    error: likedError,
    mutate: mutateLiked,
  } = useSWR<any[]>(
    activeTab === "liked" && isOnline ? "/users/liked-stories" : null,
    async () => {
      const token = await ensureValidToken();
      if (!token) return [];
      const res = await fetch(
        `${getApiBaseUrl()}/users/liked-stories?page=1&limit=50`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        throw new Error("Could not load liked stories");
      }
      const json = await res.json();
      const stories = json?.data?.stories ?? json?.stories ?? [];
      return Array.isArray(stories) ? stories : [];
    },
    { revalidateOnFocus: false },
  );

  // Offline downloads from IndexedDB
  const {
    offlineStories,
    isLoading: isLoadingOffline,
    storageInfo,
    deleteOfflineStory,
  } = useOfflineStories();

  const mapStory = useCallback(
    (story: any) => ({
      id: story.id,
      title: story.title,
      description: story.description,
      imageUrl: story.imageUrl,
      coverImage: story.imageUrl,
      author: story.author,
      genres: story.genres || [],
      status: story.storyStatus,
      storyStatus: story.storyStatus,
      likeCount: story.likeCount ?? 0,
      commentCount: story.commentCount ?? 0,
      viewCount: story.viewCount ?? 0,
      progress: readingProgress[story.id] || 0,
    }),
    [readingProgress],
  );

  const historyStories = useMemo(
    () =>
      history.map((item: any) => {
        const story = item.story;
        if (!story) {
          return {
            id: item.storyId || `deleted-${item.id}`,
            title: "Unavailable Story",
            description: "This story is no longer available.",
            imageUrl: "/images/storytime-fallback.png",
            coverImage: "/images/storytime-fallback.png",
            author: { penName: "Former Author" },
            genres: [],
            status: "deleted",
            progress: 0,
            isDeleted: true,
          };
        }
        return {
          ...mapStory(story),
          lastReadAt: item.lastReadAt || item.updatedAt,
        };
      }),
    [history, mapStory],
  );

  const savedStories = useMemo(
    () => savedStoriesData.map(mapStory),
    [savedStoriesData, mapStory],
  );

  const likedStories = useMemo(
    () => likedStoriesData.map(mapStory),
    [likedStoriesData, mapStory],
  );

  const downloadedStories = useMemo(
    () =>
      offlineStories.map((offline) => ({
        id: offline.id,
        title: offline.title,
        description: offline.description,
        imageUrl: offline.coverImage,
        coverImage: offline.coverImage,
        coverImageBlob: offline.coverImageBlob,
        author: offline.author,
        genres: offline.genres,
        status: offline.status,
        ...offline.metadata,
      })),
    [offlineStories],
  );

  // Most recent readable story for Continue Reading banner
  const latest = progressData?.latest;
  const continueStory = latest ? mapStory(latest.story) : undefined;
  const resumePart = latest?.lastReadChapter ?? latest?.lastReadEpisode;

  const currentStories =
    activeTab === "saved"
      ? savedStories
      : activeTab === "history"
        ? historyStories
        : activeTab === "liked"
          ? likedStories
          : downloadedStories;

  const isCurrentTabLoading =
    (activeTab === "saved" && isLoadingSaved && isOnline) ||
    (activeTab === "history" && isLoadingHistory && page === 1 && isOnline) ||
    (activeTab === "liked" && isLoadingLiked && isOnline) ||
    (activeTab === "downloads" && isLoadingOffline);

  const currentTabError =
    activeTab === "saved"
      ? savedError
      : activeTab === "history"
        ? historyError
        : activeTab === "liked"
          ? likedError
          : null;

  const retryCurrentTab = useCallback(() => {
    if (activeTab === "saved") void mutateSaved();
    else if (activeTab === "history") void mutateHistory();
    else if (activeTab === "liked") void mutateLiked();
  }, [activeTab, mutateHistory, mutateLiked, mutateSaved]);

  // Infinite scroll for History tab
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && !isLoadingHistory && page < totalPages) {
        setPage((prev) => prev + 1);
      }
    },
    [isLoadingHistory, page, totalPages],
  );

  useEffect(() => {
    const element = observerTarget.current;
    const observer = new IntersectionObserver(handleObserver, { threshold: 0 });
    if (element) observer.observe(element);
    return () => {
      if (element) observer.unobserve(element);
    };
  }, [handleObserver]);

  const tabs: Array<{
    id: LibraryTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "saved", label: "Saved", icon: Bookmark },
    { id: "history", label: "History", icon: History },
    { id: "liked", label: "Liked", icon: Heart },
    { id: "downloads", label: "Downloads", icon: HardDrive },
  ];

  return (
    <div className="pb-20 md:pb-6 min-h-screen bg-accent-shade-1">
      {/* Header + Go Premium / Manage Subscription */}
      <div className="flex items-center justify-between gap-3 px-4 md:px-6 lg:px-8 pt-5 pb-3">
        <div>
          <h1 className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}>
            Library
          </h1>
          <p className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}>
            Your saved books, reading history, and offline copies
          </p>
        </div>

        <Link
          href="/premium"
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition-colors shrink-0 ${Magnetik_Medium.className} ${
            isPremium
              ? "bg-primary-colour/10 text-primary-colour hover:bg-primary-colour/15"
              : "bg-complimentary-colour text-white hover:opacity-90 shadow-sm"
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
          <span>{isPremium ? "My Premium" : "Go Premium"}</span>
        </Link>
      </div>

      {isOnline && <FollowedAuthors />}
      {/* Continue Reading Banner */}
      {isOnline && (
        <div className="px-4 md:px-6 lg:px-8 pb-3">
          {progressError ? (
            <button type="button" className="p-3 underline" onClick={() => retryProgress()}>Retry loading reading progress</button>
          ) : loadingProgress && !continueStory ? (
            <Skeleton className="h-20 w-full rounded-2xl" />
          ) : continueStory ? (
            <Link
              href={`/story/${continueStory.id}/read${resumePart ? "?resumePart=" + resumePart : ""}`}
              className="flex items-center gap-3 rounded-2xl border border-light-grey-2 bg-white p-3 shadow-sm hover:border-complimentary-colour/60 transition-colors"
            >
              <div className="relative w-12 h-16 rounded-lg overflow-hidden shrink-0">
                <StoryCoverImage
                  src={continueStory.imageUrl}
                  alt={continueStory.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-[10px] uppercase tracking-wider text-complimentary-colour ${Magnetik_Bold.className}`}
                >
                  Continue Reading{resumePart ? " - " + (latest.lastReadChapter ? "Chapter " : "Episode ") + resumePart : ""}
                </p>
                <p
                  className={`text-sm text-primary-colour truncate ${Magnetik_Bold.className}`}
                >
                  {continueStory.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1.5 rounded-full bg-light-grey-2 overflow-hidden max-w-[140px]">
                    <div
                      className="h-full bg-complimentary-colour rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, continueStory.progress || 0))}%`,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[11px] text-primary-shade-4 tabular-nums ${Magnetik_Regular.className}`}
                  >
                    {continueStory.progress > 0
                      ? `${Math.round(continueStory.progress)}% read`
                      : "Resume"}
                  </span>
                </div>
              </div>
              <span className="flex items-center justify-center w-9 h-9 rounded-full bg-complimentary-colour/10 text-complimentary-colour shrink-0">
                <ChevronRight className="w-5 h-5" />
              </span>
            </Link>
          ) : null}
        </div>
      )}

      {isOnline && <div className="px-4 md:px-6 lg:px-8"><SponsoredCard placement="library" /></div>}
      {/* Reading Activity Summary (Checklist A.8) */}
      {isOnline && stats && (
        <div className="px-4 md:px-6 lg:px-8 pb-3">
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-light-grey-2 bg-white p-3 text-center">
            <div>
              <p className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}>
                {Number(stats.storiesRead || 0).toLocaleString()}
              </p>
              <p className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Stories Read
              </p>
            </div>
            <div className="border-x border-light-grey-2">
              <p className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}>
                {Object.values(readingProgress).filter((p) => p >= 95).length}
              </p>
              <p className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Completed
              </p>
            </div>
            <Link href="/community" className="block hover:opacity-80">
              <p className={`text-sm text-complimentary-colour ${Magnetik_Bold.className}`}>
                Leaderboard →
              </p>
              <p className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Community Rank
              </p>
            </Link>
          </div>
        </div>
      )}

      {/* Reading Reminder (Checklist A.4) */}
      {isOnline && (
        <div className="px-4 md:px-6 lg:px-8 pb-3">
          <WorkspaceReminderBar kind="reading" />
        </div>
      )}

      {/* Tabs: Saved | History | Liked | Downloads */}
      <div className="px-4 md:px-6 lg:px-8 pb-4 overflow-x-auto no-scrollbar">
        <div className="flex gap-5 border-b border-light-grey-2 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 pb-3 text-sm relative transition-colors whitespace-nowrap ${
                  active
                    ? `text-complimentary-colour ${Magnetik_Bold.className}`
                    : `text-primary-shade-3 hover:text-primary-colour ${Magnetik_Regular.className}`
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {active && (
                  <div className="right-0 bottom-0 left-0 absolute bg-complimentary-colour rounded-full h-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Indicator */}
      {activeTab !== "downloads" && !isOnline && (
        <div className="px-4">
          <OfflineIndicator />
        </div>
      )}

      {/* Loading State */}
      {isCurrentTabLoading && (
        <div className="px-4">
          <StoryGridSkeleton count={6} />
        </div>
      )}

      {/* Storage Info for Downloads Tab */}
      {activeTab === "downloads" &&
        !isLoadingOffline &&
        downloadedStories.length > 0 && (
          <div className="px-4 pb-4">
            <div className="flex items-center gap-3 p-4 rounded-lg bg-accent-colour/50">
              <HardDrive className="w-5 h-5 text-complimentary-colour" />
              <div className="flex-1">
                <p
                  className={`text-primary text-xs ${Magnetik_Medium.className}`}
                >
                  Storage Used
                </p>
                <p
                  className={`text-primary-shade-3 text-[10px] ${Magnetik_Regular.className}`}
                >
                  {formatBytes(storageInfo.usage)} of{" "}
                  {formatBytes(storageInfo.quota)} (
                  {storageInfo.percentUsed.toFixed(1)}%)
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-primary text-sm ${Magnetik_Bold.className}`}
                >
                  {downloadedStories.length}
                </p>
                <p
                  className={`text-primary-shade-3 text-[10px] ${Magnetik_Regular.className}`}
                >
                  {downloadedStories.length === 1 ? "story" : "stories"}
                </p>
              </div>
            </div>
          </div>
        )}

      {/* Stories Grid */}
      {!isCurrentTabLoading && (activeTab === "downloads" || isOnline) && (
        <div className="px-4">
          {currentStories.length > 0 ? (
            <>
              <div className="gap-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {currentStories.map((story: any) => (
                  <div key={story.id} className="relative">
                    <OfflineAwareStoryCard
                      story={story}
                      hideStats={activeTab === "history" || activeTab === "saved"}
                      isOffline={activeTab === "downloads" && !isOnline}
                    />
                    {activeTab === "downloads" && (
                      <button
                        type="button"
                        aria-label={`Remove ${story.title} download`}
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          await deleteOfflineStory(story.id);
                        }}
                        className="top-2 right-2 z-20 absolute bg-red-500 hover:bg-red-600 shadow-lg p-2 rounded-full text-white transition-colors"
                        title="Remove download"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {activeTab === "history" && page < totalPages && (
                <div ref={observerTarget} className="flex justify-center py-4">
                  <div className="border-complimentary-colour border-b-2 rounded-full w-6 h-6 animate-spin"></div>
                </div>
              )}
            </>
          ) : currentTabError ? (
            <div className="flex flex-col justify-center items-center px-4 py-14 rounded-2xl border border-light-grey-2 bg-white">
              <AlertCircle className="w-9 h-9 text-complimentary-colour mb-3" />
              <h3
                className={`text-sm text-primary-colour text-center mb-1.5 ${Magnetik_Bold.className}`}
              >
                Couldn&apos;t load your stories
              </h3>
              <p
                className={`text-xs text-primary-shade-4 text-center mb-5 max-w-xs ${Magnetik_Regular.className}`}
              >
                The connection timed out or failed. Tap below to try loading
                again.
              </p>
              <button
                type="button"
                onClick={retryCurrentTab}
                className={`inline-flex items-center gap-2 rounded-full bg-complimentary-colour text-white px-5 py-2.5 text-xs hover:opacity-95 transition-opacity ${Magnetik_Medium.className}`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col justify-center items-center px-4 py-16">
              <div className="flex justify-center items-center bg-complimentary-colour/10 mb-4 rounded-full w-20 h-20">
                <BookOpen className="w-10 h-10 text-complimentary-colour" />
              </div>
              <h3
                className={`text-sm text-primary-colour text-center mb-2 ${Magnetik_Medium.className}`}
              >
                {activeTab === "saved"
                  ? "No saved stories yet"
                  : activeTab === "history"
                    ? "No reading history yet"
                    : activeTab === "liked"
                      ? "No liked stories yet"
                      : "No downloaded stories"}
              </h3>
              <p
                className={`text-xs text-primary-shade-4 text-center mb-6 ${Magnetik_Regular.className}`}
              >
                {activeTab === "saved"
                  ? "Tap the Bookmark icon on any story to save it here."
                  : activeTab === "history"
                    ? "Stories you read will appear here automatically."
                    : activeTab === "liked"
                      ? "Stories you like will appear here."
                      : "Download stories to read them offline anytime."}
              </p>
              <Link
                href="/home"
                className={`rounded-full bg-primary-colour text-white px-5 py-2.5 text-xs ${Magnetik_Medium.className}`}
              >
                Browse stories
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NewLibraryView;
