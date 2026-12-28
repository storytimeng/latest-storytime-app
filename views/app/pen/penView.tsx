"use client";
import {WriterInsights} from "@/components/WriterInsights";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { Button } from "@heroui/button";
import {
  ArrowLeft,
  Plus,
  BookOpen,
  Library,
  Trash2,
  Crown,
  ChevronRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";
import { WorkspaceReminderBar } from "@/components/reusables/WorkspaceReminderBar";
import { ExclusivityDashboardPanel } from "@/components/reusables/ExclusivityDashboardPanel";

import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { StoryCard } from "@/components/reusables/customUI";
import { DeleteStoryModal } from "@/components/reusables/customUI/DeleteStoryModal";
import { DeletionRequestsModal } from "@/components/reusables/customUI/DeletionRequestsModal";
import { normalizeStoryStatus } from "@/components/reusables/customUI/StoryStatusIcon";
import { useRouter, useSearchParams } from "next/navigation";
import { PenPageSkeleton } from "@/components/skeletons/AppSkeletons";
import { rewriteForCapacitor } from "@/lib/linkRewrite";

import { useUserProfile } from "@/src/hooks/useUserProfile";
import { useLibrary } from "@/src/hooks/useLibrary";
import { useDeleteStory } from "@/src/hooks/useStoryMutations";
import { useDeletionRequests } from "@/src/hooks/useDeletionRequests";
import { useStateCachedFetch } from "@/src/hooks/useStateCachedFetch";
import { useRoutePrefetch } from "@/src/hooks/useStateCachePrefetch";
import { APP_CACHE_KEYS } from "@/src/stores/dataCacheKeys";
import type { StoryResponseDto } from "@/src/client/types.gen";

// Locally extend StoryResponseDto for UI needs
type ExtendedStory = StoryResponseDto & {
  lastEdited?: string;
  writingDate?: string;
  updatedAt?: string;
  status?: string;
  storyStatus?: string;
};

type TabKey = "Recent" | "Ongoing" | "Published" | "Drafts";

function storyStatusKind(story: ExtendedStory) {
  return normalizeStoryStatus(story.storyStatus || story.status);
}

const PEN_CACHE_KEY = APP_CACHE_KEYS.myLibrary;

const VALID_TABS: TabKey[] = ["Recent", "Ongoing", "Published", "Drafts"];

const PenView = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    router.prefetch("/");
    router.prefetch("/library");
    router.prefetch("/new-story");
  }, [router]);

  const penCache = useStateCachedFetch<any[]>(PEN_CACHE_KEY);
  useRoutePrefetch(["/", "/library", "/new-story", "/home"]);

  const urlTab = searchParams.get("tab") as TabKey | null;
  const urlView = searchParams.get("view");
  const initialTab: TabKey =
    urlTab && VALID_TABS.includes(urlTab) ? urlTab : "Recent";

  const [selectedTab, setSelectedTab] = useState<TabKey>(initialTab);
  const [showAllStories, setShowAllStories] = useState(
    urlView === "all" || Boolean(urlTab && VALID_TABS.includes(urlTab)),
  );

  useEffect(() => {
    const t = searchParams.get("tab") as TabKey | null;
    const v = searchParams.get("view");
    if (t && VALID_TABS.includes(t)) {
      setSelectedTab(t);
      setShowAllStories(true);
    } else if (v === "all") {
      setShowAllStories(true);
    } else if (!v && !t) {
      setShowAllStories(false);
    }
  }, [searchParams]);

  const updatePenUrl = (viewAll: boolean, tab: TabKey = selectedTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (viewAll) {
      params.set("view", "all");
      params.set("tab", tab);
    } else {
      params.delete("view");
      params.delete("tab");
    }
    const qs = params.toString();
    router.replace(qs ? `/pen?${qs}` : "/pen", { scroll: false });
  };
  const { isPremium } = usePremiumFeatures();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletionHistoryOpen, setIsDeletionHistoryOpen] = useState(false);
  const [storyToDelete, setStoryToDelete] = useState<{
    id: string | number;
    title: string;
    isDraft: boolean;
  } | null>(null);
  const { pendingCount, mutate: mutateDeletionRequests } =
    useDeletionRequests();
  const deleteCountdown = useRef(5);
  const countdownInterval = useRef<NodeJS.Timeout | null>(null);
  const [canDelete, setCanDelete] = useState(false);
  const [countdownDisplay, setCountdownDisplay] = useState(5);

  // Get current user profile
  const { user } = useUserProfile();
  // Fetch stories from user's library (always revalidate on mount so newly saved drafts appear immediately)
  const { stories, isLoading, error: libraryError, mutate } = useLibrary();

  useEffect(() => {
    void mutate();
  }, [mutate]);

  // Mirror the live result into the state cache so a hard reload
  // / cold start lands on a populated list, not a spinner.
  useEffect(() => {
    if (stories && stories.length > 0) {
      penCache.writeBack(stories);
    }
  }, [stories, penCache]);

  // Effective list to render. Prefer the live fetch; fall back to the
  // cached value so a cold start renders immediately.
  const effectiveStories = useMemo(
    () =>
      stories && stories.length > 0 ? stories : (penCache.cachedValue ?? []),
    [stories, penCache.cachedValue],
  );

  // Most recently edited draft for the Resume Draft shortcut
  const latestDraft = useMemo(() => {
    if (!effectiveStories?.length) return null;
    const drafts = effectiveStories.filter(
      (s: ExtendedStory) => storyStatusKind(s) === "draft",
    );
    if (!drafts.length) return null;
    return [...drafts].sort(
      (a: ExtendedStory, b: ExtendedStory) =>
        new Date(b.lastEdited || b.updatedAt || b.writingDate || 0).getTime() -
        new Date(a.lastEdited || a.updatedAt || a.writingDate || 0).getTime(),
    )[0];
  }, [effectiveStories]);

  // Delete story hook
  const { deleteStory, isDeleting } = useDeleteStory();

  // Writing Activity & Performance metrics across user's stories (Checklist A.5 & A.8)
  const writerStats = useMemo(() => {
    const all = (effectiveStories ?? []) as ExtendedStory[];
    const published = all.filter((s) => storyStatusKind(s) !== "draft");
    const draftsCount = all.length - published.length;
    const totalViews = published.reduce(
      (sum, s) => sum + Number((s as any).viewCount || 0),
      0,
    );
    const totalLikes = published.reduce(
      (sum, s) => sum + Number((s as any).likeCount || 0),
      0,
    );
    return {
      publishedCount: published.length,
      draftsCount,
      totalViews,
      totalLikes,
    };
  }, [effectiveStories]);
  const filteredStories = useMemo(() => {
    if (!effectiveStories) return [];
    switch (selectedTab) {
      case "Recent":
        return [...effectiveStories].sort(
          (a, b) =>
            new Date(b.lastEdited || b.writingDate || b.updatedAt).getTime() -
            new Date(a.lastEdited || a.writingDate || a.updatedAt).getTime(),
        );
      case "Ongoing":
        return effectiveStories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "ongoing",
        );
      case "Published":
        return effectiveStories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "completed",
        );
      case "Drafts":
        return effectiveStories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "draft",
        );
      default:
        return effectiveStories;
    }
  }, [selectedTab, effectiveStories]);

  const hasStories = filteredStories.length > 0;

  const handleEditStory = (storyId: string | number) => {
    router.push(rewriteForCapacitor(`/edit-story/${storyId}`));
  };

  // Find story by id from filteredStories
  const handleDeleteStory = (storyId: string | number) => {
    const story = filteredStories.find((s: ExtendedStory) => s.id === storyId);
    if (story) {
      setStoryToDelete({
        id: storyId,
        title: (story as ExtendedStory).title,
        isDraft: storyStatusKind(story) === "draft",
      });
      deleteCountdown.current = 5;
      setCountdownDisplay(5);
      setCanDelete(false);
      setIsDeleteModalOpen(true);
    }
  };

  // Countdown timer for delete button
  useEffect(() => {
    if (isDeleteModalOpen) {
      deleteCountdown.current = 5;
      setCountdownDisplay(5);
      setCanDelete(false);

      countdownInterval.current = setInterval(() => {
        deleteCountdown.current -= 1;
        setCountdownDisplay(deleteCountdown.current);
        if (deleteCountdown.current <= 0) {
          setCanDelete(true);
          if (countdownInterval.current) {
            clearInterval(countdownInterval.current);
          }
        }
      }, 1000);
    }

    return () => {
      if (countdownInterval.current) {
        clearInterval(countdownInterval.current);
      }
    };
  }, [isDeleteModalOpen]);

  const confirmDelete = async (reason?: string) => {
    if (storyToDelete) {
      const deletedId = String(storyToDelete.id);
      const success = await deleteStory(deletedId, {
        isDraft: storyToDelete.isDraft,
        reason,
      });

      if (success) {
        const nextStories = (stories ?? []).filter(
          (s: ExtendedStory) => String(s.id) !== deletedId,
        );
        penCache.writeBack(nextStories);
        await mutate(nextStories, { revalidate: true });
        if (!storyToDelete.isDraft) {
          void mutateDeletionRequests();
        }
      }

      setIsDeleteModalOpen(false);
      setStoryToDelete(null);
    }
  };

  const cancelDelete = () => {
    setIsDeleteModalOpen(false);
    setStoryToDelete(null);
  };

  const handleViewStory = (storyId: string | number) => {
    router.push(rewriteForCapacitor(`/story/${storyId}`));
  };

  // Empty State renderer (when user has no stories at all)
  const renderEmptyState = () => (
    <div className="relative mx-auto max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl min-h-screen bg-accent-shade-1">
      {/* Library & Deletion Requests Buttons */}
      <div className="top-4 right-4 z-10 absolute flex items-center gap-2">
        {pendingCount > 0 && (
          <Button
            className={`bg-accent-shade-2 text-primary-colour border border-light-grey-2 px-3 rounded-full text-[10px] ${Magnetik_Regular.className}`}
            size="sm"
            onPress={() => setIsDeletionHistoryOpen(true)}
          >
            <Trash2 className="w-3 h-3" />
            Deletion Requests ({pendingCount})
          </Button>
        )}
        <Button
          className={`bg-primary-shade-6 text-universal-white px-4 rounded-full text-[10px] ${Magnetik_Regular.className}`}
          size="sm"
          onPress={() => router.push("/library")}
        >
          <Library className="w-3 h-3" />
          Library
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex flex-col justify-center items-center px-4 min-h-screen">
        {/* Illustration */}
        <div className="flex justify-center items-center bg-complimentary-colour/10 mb-8 rounded-2xl w-32 h-32">
          <BookOpen className="w-20 h-20 text-complimentary-colour" />
        </div>

        {/* Title */}
        <h1
          className={`text-xl text-primary-colour text-center mb-12 ${Magnetik_Bold.className}`}
        >
          Write a new story on Storytime
        </h1>

        {/* Create Story Button */}

        <Button
          variant="bordered"
          className="bg-transparent hover:bg-primary-colour/5 py-4 border-primary-colour border-dashed w-full text-primary-colour"
          onPress={() => router.push("/new-story")}
        >
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            <span className={`text-base ${Magnetik_Medium.className}`}>
              Create a new story
            </span>
          </div>
        </Button>

        <div className="space-y-3 mt-6 w-full">
          <WorkspaceReminderBar kind="writing" />
          <ExclusivityDashboardPanel />
        </div>
      </div>
    </div>
  );

  // My Stories Preview renderer (when user has stories but not in "see all" view)
  const renderMyStoriesPreview = () => (
    <div className="space-y-5">
      {/* Write Dashboard Header + Go Premium */}
      <div className="flex justify-between items-center pt-5">
        <div>
          <h1
            className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
          >
            Write
          </h1>
          <p
            className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Manage your drafts, published stories, and writing goals
          </p>
        </div>
        <Button
          size="sm"
          className={`rounded-full px-3.5 text-xs ${Magnetik_Medium.className} ${
            isPremium
              ? "bg-primary-colour/10 text-primary-colour"
              : "bg-complimentary-colour text-white"
          }`}
          onPress={() => router.push("/premium")}
        >
          <Crown className="mr-1 w-3.5 h-3.5" />
          {isPremium ? "My Premium" : "Go Premium"}
        </Button>
      </div>

      {/* Writing Activity & Performance Summary (Checklist A.5 & A.8) */}
      <div className="gap-2 grid grid-cols-4 bg-white p-3 border border-light-grey-2 rounded-2xl text-center">
        <div>
          <p
            className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
          >
            {writerStats.publishedCount}
          </p>
          <p
            className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Published
          </p>
        </div>
        <div className="border-light-grey-2 border-l">
          <p
            className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
          >
            {writerStats.draftsCount}
          </p>
          <p
            className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Drafts
          </p>
        </div>
        <div className="border-light-grey-2 border-l">
          <p
            className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
          >
            {writerStats.totalViews.toLocaleString()}
          </p>
          <p
            className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Total Reads
          </p>
        </div>
        <div className="border-light-grey-2 border-l">
          <p
            className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
          >
            {writerStats.totalLikes.toLocaleString()}
          </p>
          <p
            className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Total Likes
          </p>
        </div>
      </div>

      <WriterInsights stories={((effectiveStories??[]) as ExtendedStory[]).filter(s=>storyStatusKind(s)!=="draft").map(s=>({id:String(s.id),title:s.title||"Untitled"}))}/>
      {/* Resume Draft Shortcut */}
      {latestDraft && (
        <button
          type="button"
          onClick={() => handleEditStory(latestDraft.id)}
          className="flex justify-between items-center gap-3 bg-[#FFF4E6] p-4 border border-complimentary-colour/30 hover:border-complimentary-colour rounded-2xl w-full text-left transition-colors"
        >
          <div className="min-w-0">
            <p
              className={`text-[10px] uppercase tracking-wider text-complimentary-colour ${Magnetik_Bold.className}`}
            >
              Resume Draft
            </p>
            <p
              className={`text-sm text-[#361B17] truncate ${Magnetik_Bold.className}`}
            >
              {latestDraft.title || "Untitled Draft"}
            </p>
            <p
              className={`text-[11px] text-[#6B573F] ${Magnetik_Regular.className}`}
            >
              Saved draft · tap to continue editing
            </p>
          </div>
          <span className="flex justify-center items-center bg-complimentary-colour rounded-full w-9 h-9 text-white shrink-0">
            <ChevronRight className="w-5 h-5" />
          </span>
        </button>
      )}

      {/* Writing Reminder (Checklist A.5) */}
      <WorkspaceReminderBar kind="writing" />

      {/* Only on Storytime Agreement Reference & Review Notices (Checklist A.6) */}
      <ExclusivityDashboardPanel />

      {/* Create New Story Button */}
      <div>
        <Button
          variant="bordered"
          className="bg-transparent hover:bg-complimentary-colour/5 border-2 border-complimentary-colour border-dashed w-full text-complimentary-colour"
          onPress={() => router.push("/new-story")}
        >
          <div className="flex items-center gap-2 my-3">
            <Plus className="w-5 h-5" />
            <span className={`text-base ${Magnetik_Regular.className}`}>
              Create a new story
            </span>
          </div>
        </Button>
      </div>

      {/* Library & Deletion Requests */}
      <div className="flex justify-end gap-2 mt-2">
        <Button
          className={`bg-accent-shade-2 text-primary-colour border border-light-grey-2 px-3 rounded-full text-[10px] ${Magnetik_Regular.className}`}
          size="sm"
          onPress={() => setIsDeletionHistoryOpen(true)}
        >
          <Trash2 className="w-3 h-3" />
          Deletion Requests{pendingCount > 0 ? ` (${pendingCount})` : ""}
        </Button>
        <Button
          className={`bg-primary-shade-6 text-universal-white px-4 rounded-full text-[10px] ${Magnetik_Regular.className}`}
          size="sm"
          onPress={() => router.push("/library")}
        >
          <Library className="w-3 h-3" />
          Library
        </Button>
      </div>

      {/* My Stories Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className={`body-text-small-medium-auto text-primary-colour`}>
            My Stories
          </h2>
          <Button
            variant="light"
            className="p-0 h-auto body-text-smallest-medium-auto text-grey-2"
            onPress={() => {
              setShowAllStories(true);
              updatePenUrl(true, selectedTab);
            }}
          >
            See all
          </Button>
        </div>

        {/* Stories Grid - Show first 4 stories */}
        <div className="gap-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredStories
            .slice(0, 4)
            .map((story: ExtendedStory, idx: number) => (
              <StoryCard
                key={(story as ExtendedStory).id ?? idx}
                story={story as ExtendedStory}
                mode="pen"
                onEdit={handleEditStory}
                onDelete={handleDeleteStory}
                onClick={handleViewStory}
              />
            ))}
        </div>
      </div>
    </div>
  );

  // Full Stories List renderer (when "See all" is clicked - with library-style underline tabs)
  const renderAllStoriesView = () => (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-6 border-light-grey-2 border-b overflow-x-auto no-scrollbar">
        {VALID_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setSelectedTab(tab);
              updatePenUrl(true, tab);
            }}
            className={`pb-3 text-sm relative whitespace-nowrap transition-colors ${
              selectedTab === tab
                ? `text-complimentary-colour ${Magnetik_Bold.className}`
                : `text-primary-shade-3 ${Magnetik_Regular.className}`
            }`}
          >
            {tab}
            {selectedTab === tab && (
              <div className="right-0 bottom-0 left-0 absolute bg-complimentary-colour rounded-full h-1" />
            )}
          </button>
        ))}
      </div>

      {/* Stories Grid */}
      {filteredStories.length > 0 ? (
        <div className="gap-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredStories.map((story: ExtendedStory, idx: number) => (
            <StoryCard
              key={(story as ExtendedStory).id ?? idx}
              story={story as ExtendedStory}
              mode="pen"
              onEdit={handleEditStory}
              onDelete={handleDeleteStory}
              onClick={handleViewStory}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col justify-center items-center py-12">
          <div className="flex justify-center items-center bg-light-grey-2 mb-4 rounded-full w-16 h-16">
            <BookOpen className="w-8 h-8 text-gray-400" />
          </div>
          <p
            className={`text-center text-gray-500 ${Magnetik_Regular.className}`}
          >
            No stories in {selectedTab.toLowerCase()} yet
          </p>
        </div>
      )}
    </div>
  );

  // Render appropriate view based on state - never flash EmptyState while loading
  if (isLoading && !hasStories) {
    return <PenPageSkeleton />;
  }

  if (libraryError && !hasStories) {
    return (
      <div className="mx-auto px-4 md:px-6 lg:px-8 pt-16 max-w-[28rem] md:max-w-3xl min-h-screen bg-accent-shade-1">
        <div className="space-y-3 bg-white p-6 border border-light-grey-2 rounded-2xl text-center">
          <AlertCircle className="mx-auto w-9 h-9 text-complimentary-colour" />
          <h2
            className={`text-base text-primary-colour ${Magnetik_Bold.className}`}
          >
            Couldn&apos;t load your workspace
          </h2>
          <p
            className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
          >
            Your drafts and published stories are safe - we just couldn&apos;t
            reach the server right now.
          </p>
          <button
            type="button"
            onClick={() => {
              void mutate();
            }}
            className={`inline-flex items-center gap-2 rounded-full bg-complimentary-colour text-white px-5 py-2.5 text-xs hover:opacity-95 transition-opacity ${Magnetik_Medium.className}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  if (!hasStories) {
    return (
      <>
        {renderEmptyState()}
        <DeleteStoryModal
          isOpen={isDeleteModalOpen}
          story={storyToDelete}
          isDeleting={isDeleting}
          canDelete={canDelete}
          countdownDisplay={countdownDisplay}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
        <DeletionRequestsModal
          isOpen={isDeletionHistoryOpen}
          onClose={() => setIsDeletionHistoryOpen(false)}
          onRequestAgain={(story) => {
            setStoryToDelete({
              id: story.id,
              title: story.title,
              isDraft: normalizeStoryStatus(story.storyStatus) === "draft",
            });
            deleteCountdown.current = 5;
            setCountdownDisplay(5);
            setCanDelete(false);
            setIsDeleteModalOpen(true);
          }}
        />
      </>
    );
  }

  if (showAllStories) {
    return (
      <>
        <div className="mx-auto px-4 md:px-6 lg:px-8 pb-20 md:pb-6 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl min-h-screen bg-accent-shade-1">
          {/* Custom Header for All Stories View */}
          <div className="relative flex justify-center items-center mb-6 pt-4">
            <button
              onClick={() => {
                setShowAllStories(false);
                updatePenUrl(false);
              }}
              className="left-0 absolute text-primary-colour"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="body-text-small-medium-auto text-primary-colour">
              My Stories
            </h1>
          </div>

          {/* Full Stories View with Tabs */}
          {renderAllStoriesView()}
        </div>

        <DeleteStoryModal
          isOpen={isDeleteModalOpen}
          story={storyToDelete}
          isDeleting={isDeleting}
          canDelete={canDelete}
          countdownDisplay={countdownDisplay}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
        <DeletionRequestsModal
          isOpen={isDeletionHistoryOpen}
          onClose={() => setIsDeletionHistoryOpen(false)}
          onRequestAgain={(story) => {
            setStoryToDelete({
              id: story.id,
              title: story.title,
              isDraft: normalizeStoryStatus(story.storyStatus) === "draft",
            });
            deleteCountdown.current = 5;
            setCountdownDisplay(5);
            setCanDelete(false);
            setIsDeleteModalOpen(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <div className="mx-auto px-4 md:px-6 lg:px-8 pb-20 md:pb-6 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl min-h-screen bg-accent-shade-1">
        {/* Main Content - My Stories Preview */}
        {renderMyStoriesPreview()}
      </div>

      <DeleteStoryModal
        isOpen={isDeleteModalOpen}
        story={storyToDelete}
        isDeleting={isDeleting}
        canDelete={canDelete}
        countdownDisplay={countdownDisplay}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />
      <DeletionRequestsModal
        isOpen={isDeletionHistoryOpen}
        onClose={() => setIsDeletionHistoryOpen(false)}
        onRequestAgain={(story) => {
          setStoryToDelete({
            id: story.id,
            title: story.title,
            isDraft: normalizeStoryStatus(story.storyStatus) === "draft",
          });
          deleteCountdown.current = 5;
          setCountdownDisplay(5);
          setCanDelete(false);
          setIsDeleteModalOpen(true);
        }}
      />
    </>
  );
};

export default PenView;
