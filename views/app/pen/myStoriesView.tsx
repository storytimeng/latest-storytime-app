"use client";

import React, { useState, useMemo } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@heroui/button";
import { ArrowLeft, X, BookOpen } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { rewriteForCapacitor } from "@/lib/linkRewrite";
import PageHeader from "@/components/reusables/customUI/pageHeader";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { StoryCard } from "@/components/reusables/customUI";
import { normalizeStoryStatus } from "@/components/reusables/customUI/StoryStatusIcon";
import { useLibrary } from "@/src/hooks/useLibrary";
import { useDeleteStory } from "@/src/hooks/useStoryMutations";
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

function tabFromQuery(value: string | null): TabKey {
  switch ((value || "").toLowerCase()) {
    case "drafts":
    case "draft":
      return "Drafts";
    case "ongoing":
      return "Ongoing";
    case "published":
    case "completed":
    case "complete":
      return "Published";
    case "recent":
    default:
      return "Recent";
  }
}

function queryFromTab(tab: TabKey): string {
  switch (tab) {
    case "Drafts":
      return "drafts";
    case "Ongoing":
      return "ongoing";
    case "Published":
      return "published";
    case "Recent":
      return "recent";
    default: {
      const _exhaustive: never = tab;
      return _exhaustive;
    }
  }
}

function storyStatusKind(story: ExtendedStory) {
  return normalizeStoryStatus(story.storyStatus || story.status);
}

const MyStoriesView = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedTab = tabFromQuery(searchParams.get("tab"));
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [storyToDelete, setStoryToDelete] = useState<{
    id: string | number;
    title: string;
    isDraft: boolean;
  } | null>(null);
  const deleteCountdown = React.useRef(5);
  const countdownInterval = React.useRef<NodeJS.Timeout | null>(null);
  const [canDelete, setCanDelete] = React.useState(false);
  const [countdownDisplay, setCountdownDisplay] = React.useState(5);

  // Fetch stories from user's library
  const { stories, isLoading, mutate } = useLibrary();

  // Delete story hook
  const { deleteStory, isDeleting } = useDeleteStory();

  const handleTabChange = (key: React.Key) => {
    const tab = key as TabKey;
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", queryFromTab(tab));
    const query = params.toString();
    router.replace(
      rewriteForCapacitor(query ? `/my-stories?${query}` : "/my-stories"),
    );
  };

  // Filter stories by tab
  const filteredStories = useMemo(() => {
    if (!stories) return [];
    switch (selectedTab) {
      case "Recent":
        return [...stories].sort(
          (a, b) =>
            new Date(b.lastEdited || b.writingDate || b.updatedAt).getTime() -
            new Date(a.lastEdited || a.writingDate || a.updatedAt).getTime(),
        );
      case "Ongoing":
        return stories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "ongoing",
        );
      case "Published":
        return stories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "completed",
        );
      case "Drafts":
        return stories.filter(
          (story: ExtendedStory) => storyStatusKind(story) === "draft",
        );
      default:
        return stories;
    }
  }, [selectedTab, stories]);

  const handleEditStory = (storyId: string | number) => {
    router.push(rewriteForCapacitor(`/edit-story/${storyId}`));
  };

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
  React.useEffect(() => {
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

  const confirmDelete = async () => {
    if (storyToDelete) {
      const deletedId = String(storyToDelete.id);
      const success = await deleteStory(deletedId, {
        isDraft: storyToDelete.isDraft,
      });

      if (success) {
        const nextStories = (stories ?? []).filter(
          (s: ExtendedStory) => String(s.id) !== deletedId,
        );
        await mutate(nextStories, { revalidate: true });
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

  return (
    <>
      <div className="min-h-screen bg-accent-shade-1 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-20 md:pb-8">
        {/* Page Header */}
        <PageHeader
          title="My Stories"
          backLink="/pen"
          className="px-0 pt-5 pb-4"
          titleClassName="text-xl md:text-2xl text-primary-colour font-bold"
        />

        {/* Tabs */}
        <div className="w-full mb-6 border-b border-primary/10">
          <div className="flex gap-8 overflow-x-auto no-scrollbar">
            {(["Recent", "Ongoing", "Published", "Drafts"] as TabKey[]).map(
              (tab) => {
                const isActive = selectedTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleTabChange(tab)}
                    className={`pb-3 text-sm relative whitespace-nowrap transition-colors ${
                      isActive
                        ? `text-complimentary-colour ${Magnetik_Bold.className}`
                        : `text-primary-shade-3 hover:text-primary-colour ${Magnetik_Regular.className}`
                    }`}
                  >
                    {tab}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-complimentary-colour rounded-full" />
                    )}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Stories Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-[230px] rounded-xl bg-black/5 animate-pulse"
              />
            ))}
          </div>
        ) : filteredStories.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
          <div className="flex flex-col items-center justify-center py-12">
            <div className="flex items-center justify-center w-16 h-16 mb-4 rounded-full bg-light-grey-2">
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

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={cancelDelete}
        placement="bottom"
        classNames={{
          backdrop: "bg-black/50",
          base: "bg-universal-white rounded-t-3xl md:rounded-3xl m-0 md:m-auto mb-0 max-w-[28rem] mx-auto",
          closeButton: "hidden",
        }}
      >
        <ModalContent>
          <ModalHeader className="flex items-center justify-between px-6 pt-6 pb-4">
            <button onClick={cancelDelete} className="text-primary-colour">
              <ArrowLeft size={20} />
            </button>
            <h2 className="flex-1 text-center body-text-small-medium-auto text-primary-colour">
              Delete Story
            </h2>
            <button onClick={cancelDelete} className="text-primary-colour">
              <X size={20} />
            </button>
          </ModalHeader>

          <ModalBody className="px-6 py-8">
            <p className="text-center body-text-small-medium-auto text-primary-colour">
              Are you sure you want to delete &ldquo;{storyToDelete?.title}
              &rdquo;?
            </p>
            <p className="mt-4 text-center text-sm text-red-600 font-medium">
              {storyToDelete?.isDraft
                ? "This action cannot be undone."
                : "Your story will be hidden immediately and submitted for admin deletion review."}
            </p>
          </ModalBody>

          <ModalFooter className="flex gap-4 px-6 pt-0 pb-8">
            <Button
              onPress={confirmDelete}
              isLoading={isDeleting}
              isDisabled={!canDelete || isDeleting}
              className="flex-1 py-7 text-base rounded-full bg-red-600 hover:bg-red-700 text-white body-text-small-medium-auto disabled:opacity-50 disabled:bg-red-400"
            >
              {canDelete ? "Yes, Delete" : `Yes (${countdownDisplay})`}
            </Button>
            <Button
              onPress={cancelDelete}
              className="flex-1 py-7 text-base bg-transparent border-2 rounded-full border-primary-colour text-primary-colour body-text-small-medium-auto"
            >
              No
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default MyStoriesView;
