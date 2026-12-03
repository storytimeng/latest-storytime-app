import React from "react";
import { mutate as globalMutate } from "swr";
import {
  storiesControllerRemove,
  storiesControllerRequestDeletion,
  storiesControllerCreate,
  storiesControllerUpdate,
  storiesControllerFindOne,
  storiesControllerCreateChapter,
  storiesControllerCreateEpisode,
  storiesControllerCreateMultipleChapters,
  storiesControllerCreateMultipleEpisodes,
} from "@/src/client";
import { getApiErrorMessage } from "@/lib/apiError";
import { showToast } from "@/lib/showNotification";
import type { CreateStoryDto, UpdateStoryDto } from "@/src/client/types.gen";
import { dataStateCache, getCachedValue } from "@/src/stores/useDataStateCache";
import { APP_CACHE_KEYS } from "@/src/stores/dataCacheKeys";
import { useReadingHistoryStore } from "@/src/stores/useReadingHistoryStore";

function extractApiErrorMessage(err: any, fallback: string): string {
  const msg =
    err?.response?.data?.message ??
    err?.message ??
    err?.error;
  if (Array.isArray(msg)) {
    return msg.filter(Boolean).join(", ") || fallback;
  }
  if (typeof msg === "string" && msg.trim().length > 0) {
    return msg;
  }
  return fallback;
}

function removeStoryFromClientCaches(storyId: string) {
  const filterStories = (list: any[]) =>
    list.filter((s: any) => String(s?.id ?? s?.storyId) !== storyId);

  const arrayKeys = [
    APP_CACHE_KEYS.homeExclusive,
    APP_CACHE_KEYS.homeRecent,
    APP_CACHE_KEYS.homeTrending,
    APP_CACHE_KEYS.homePopular,
  ];
  for (const key of arrayKeys) {
    const cached = getCachedValue<any[]>(key);
    if (Array.isArray(cached)) {
      dataStateCache.set(key, filterStories(cached));
    }
  }

  const myLibCached = getCachedValue<any>(APP_CACHE_KEYS.myLibrary);
  if (Array.isArray(myLibCached)) {
    dataStateCache.set(APP_CACHE_KEYS.myLibrary, filterStories(myLibCached));
  } else if (myLibCached && Array.isArray(myLibCached.stories)) {
    dataStateCache.set(APP_CACHE_KEYS.myLibrary, {
      ...myLibCached,
      stories: filterStories(myLibCached.stories),
    });
  }

  const historyCached = getCachedValue<any>(APP_CACHE_KEYS.readingHistory);
  if (historyCached && Array.isArray(historyCached.history)) {
    dataStateCache.set(APP_CACHE_KEYS.readingHistory, {
      ...historyCached,
      history: historyCached.history.filter(
        (item: any) => String(item?.story?.id ?? item?.storyId ?? item?.id) !== storyId,
      ),
    });
  }

  const historyStore = useReadingHistoryStore.getState();
  if (Array.isArray(historyStore.history) && historyStore.history.length > 0) {
    historyStore.setHistory({
      history: historyStore.history.filter(
        (item: any) => String(item?.story?.id ?? item?.storyId ?? item?.id) !== storyId,
      ),
      total: Math.max(0, historyStore.total - 1),
      page: 1,
      limit: 20,
      totalPages: historyStore.totalPages,
    });
  }

  void globalMutate(
    (key) =>
      typeof key === "string" &&
      (key.startsWith("/stories/") ||
        key.startsWith("/users/reading-history") ||
        key.startsWith("/users/liked-stories") ||
        key.startsWith("/notifications")),
  );
}

export function useDeleteStory() {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const deleteStory = async (
    storyId: string,
    options?: { isDraft?: boolean; reason?: string },
  ): Promise<boolean> => {
    setIsDeleting(true);
    setError(null);

    const submitDeletionRequest = async () => {
      const reqRes: any = await storiesControllerRequestDeletion({
        path: { id: storyId },
        body: options?.reason ? { reason: options.reason } : {},
        throwOnError: true,
      });
      if (reqRes?.error) {
        throw reqRes.error;
      }
      removeStoryFromClientCaches(storyId);
      showToast({
        type: "success",
        message:
          "Deletion request sent for admin review. It will remain hidden while under review.",
      });
    };

    try {
      if (options?.isDraft === false) {
        await submitDeletionRequest();
        return true;
      }

      try {
        const res: any = await storiesControllerRemove({
          path: { id: storyId },
          throwOnError: true,
        });
        if (res?.error) {
          throw res.error;
        }
        removeStoryFromClientCaches(storyId);
        showToast({
          type: "success",
          message: "Story deleted successfully!",
        });
        return true;
      } catch (removeErr: any) {
        const removeMessage = getApiErrorMessage(removeErr, "");
        if (/draft/i.test(removeMessage) && /deletion review/i.test(removeMessage)) {
          await submitDeletionRequest();
          return true;
        }
        throw removeErr;
      }
    } catch (err) {
      const errorMessage = getApiErrorMessage(
        err,
        "Failed to delete story. Please try again.",
      );
      const error = new Error(errorMessage);
      setError(error);
      showToast({
        type: "error",
        message: errorMessage,
      });
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    deleteStory,
    isDeleting,
    error,
  };
}

export function useCreateStory() {
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const createStory = async (
    storyData: CreateStoryDto,
  ): Promise<{ success: boolean; id?: string; message?: string }> => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await storiesControllerCreate({
        body: storyData,
        throwOnError: true,
      });

      const result = (response?.data as any)?.data || response?.data;
      const id = result?.id || result?._id;
      if (!id) {
        const message = "Failed to create story. Please try again.";
        setError(new Error(message));
        showToast({ type: "error", message });
        return { success: false, message };
      }

      return {
        success: true,
        id,
      };
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Failed to create story. Please try again.",
      );
      const error = err instanceof Error ? err : new Error(message);
      setError(error);
      showToast({
        type: "error",
        message,
      });
      return { success: false, message };
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createStory,
    isCreating,
    error,
  };
}

export function useUpdateStory() {
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const updateStory = async (
    storyId: string,
    storyData: UpdateStoryDto & { storyStatus?: string },
  ): Promise<boolean> => {
    setIsUpdating(true);
    setError(null);

    try {
      await storiesControllerUpdate({
        path: { id: storyId },
        body: storyData,
        throwOnError: true,
      });

      // Revalidate all SWR caches that contain this story so the UI reflects
      // the update immediately without requiring a page refresh.
      await globalMutate(`/stories/${storyId}`);

      return true;
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Failed to update story. Please try again.",
      );
      const error = err instanceof Error ? err : new Error(message);
      setError(error);
      showToast({
        type: "error",
        message,
      });
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  return {
    updateStory,
    isUpdating,
    error,
  };
}

export function useFetchStory(storyId: string | undefined) {
  const [story, setStory] = React.useState<any>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(Boolean(storyId));
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (!storyId) return;

    const fetchStory = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await storiesControllerFindOne({
          path: { id: storyId },
        });

        const result = (response?.data as any)?.data || response?.data;
        setStory(result);
      } catch (err) {
        const error =
          err instanceof Error ? err : new Error("Failed to fetch story");
        console.error("❌ Failed to fetch story:", error);
        setError(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStory();
  }, [storyId]);

  return {
    story,
    isLoading,
    error,
  };
}

export function useCreateChapter() {
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const createChapter = async (
    storyId: string,
    chapterData: any,
  ): Promise<{ success: boolean; id?: string }> => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await storiesControllerCreateChapter({
        body: {
          storyId,
          ...chapterData,
        },
        throwOnError: true,
      });

      const result = (response?.data as any)?.data || response?.data;

      // Revalidate the story (chapter flag may have been auto-enabled) and
      // the chapters list so the UI reflects the new chapter immediately.
      await Promise.all([
        globalMutate(`/stories/${storyId}`),
        globalMutate(`/stories/${storyId}/chapters`),
      ]);

      return {
        success: true,
        id: result?.id || result?._id,
      };
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error("Failed to create chapter");
      setError(error);
      showToast({
        type: "error",
        message: "Failed to create chapter. Please try again.",
      });
      return { success: false };
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createChapter,
    isCreating,
    error,
  };
}

export function useCreateMultipleChapters() {
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const createMultipleChapters = async (
    storyId: string,
    chapters: any[],
  ): Promise<{ success: boolean; count?: number; error?: string }> => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await storiesControllerCreateMultipleChapters({
        body: {
          storyId,
          chapters: chapters.map((ch, index) => ({
            storyId,
            title: ch.title,
            content: ch.body || ch.content,
            chapterNumber: index + 1,
            isDraft: ch.isDraft ?? true,
          })),
        },
        throwOnError: true,
      });

      await Promise.all([
        globalMutate(`/stories/${storyId}`),
        globalMutate(`/stories/${storyId}/chapters`),
      ]);

      return {
        success: true,
        count: chapters.length,
      };
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create multiple chapters";
      const error = new Error(errorMsg);
      console.error("❌ Failed to create multiple chapters:", error);
      setError(error);
      return {
        success: false,
        error: errorMsg,
      };
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createMultipleChapters,
    isCreating,
    error,
  };
}

export function useCreateEpisode() {
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const createEpisode = async (
    storyId: string,
    chapterId: string, // Kept for backward compatibility if needed, but might be unused for direct episodes
    episodeData: any,
  ): Promise<{ success: boolean; id?: string }> => {
    setIsCreating(true);
    setError(null);

    try {
      // Check if we need chapterId or not based on previous findings
      // For now, passing what we have, but if episodes are direct children, chapterId might be ignored or optional
      const body: any = {
        storyId,
        ...episodeData,
      };
      if (chapterId) {
        body.chapterId = chapterId;
      }

      const response = await storiesControllerCreateEpisode({
        body,
        throwOnError: true,
      });

      const result = (response?.data as any)?.data || response?.data;

      // Revalidate the story (episodes flag may have been auto-enabled) and
      // the episodes list so the UI reflects the new episode immediately.
      await Promise.all([
        globalMutate(`/stories/${storyId}`),
        globalMutate(`/stories/${storyId}/episodes`),
      ]);

      return {
        success: true,
        id: result?.id || result?._id,
      };
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error("Failed to create episode");
      setError(error);
      showToast({
        type: "error",
        message: "Failed to create episode. Please try again.",
      });
      return { success: false };
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createEpisode,
    isCreating,
    error,
  };
}

export function useCreateMultipleEpisodes() {
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const createMultipleEpisodes = async (
    storyId: string,
    episodes: any[],
  ): Promise<{ success: boolean; count?: number; error?: string }> => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await storiesControllerCreateMultipleEpisodes({
        body: {
          storyId,
          episodes: episodes.map((ep, index) => ({
            storyId,
            title: ep.title,
            content: ep.body || ep.content,
            episodeNumber: index + 1,
            isDraft: ep.isDraft ?? true,
          })),
        },
        throwOnError: true,
      });

      await Promise.all([
        globalMutate(`/stories/${storyId}`),
        globalMutate(`/stories/${storyId}/episodes`),
      ]);

      return {
        success: true,
        count: episodes.length,
      };
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create multiple episodes";
      const error = new Error(errorMsg);
      console.error("❌ Failed to create multiple episodes:", error);
      setError(error);
      return {
        success: false,
        error: errorMsg,
      };
    } finally {
      setIsCreating(false);
    }
  };

  return {
    createMultipleEpisodes,
    isCreating,
    error,
  };
}
