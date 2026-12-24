"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import { client } from "@/src/client/client.gen";
import { showToast } from "@/lib/showNotification";

interface BookmarkCheckResponse {
  saved?: boolean;
  storyId?: string;
}

/**
 * Manages saving (bookmarking) a story to the reader's personal Library.
 * Intentionally separate from useStoryLikes (appreciation) and authored stories.
 */
export function useStoryBookmark(
  storyId: string | undefined,
  isAuthenticated = false,
) {
  const [isSaved, setIsSaved] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const { data, mutate } = useSWR(
    storyId && isAuthenticated ? `/stories/${storyId}/library/check` : null,
    async () => {
      if (!storyId) return { saved: false };
      try {
        const res = await client.get({
          url: `/stories/${storyId}/library/check`,
        });
        const payload = ((res?.data as any)?.data ?? res?.data) as
          | BookmarkCheckResponse
          | undefined;
        return { saved: Boolean(payload?.saved) };
      } catch {
        return { saved: false };
      }
    },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  useEffect(() => {
    if (data !== undefined) {
      setIsSaved(Boolean(data.saved));
    }
  }, [data]);

  const toggleBookmark = useCallback(async (): Promise<boolean> => {
    if (!storyId || isUpdating) return isSaved;

    const previous = isSaved;
    const next = !previous;
    setIsSaved(next);
    setIsUpdating(true);

    try {
      const res = next
        ? await client.post({ url: `/stories/${storyId}/library` })
        : await client.delete({ url: `/stories/${storyId}/library` });

      const status =
        (res as any)?.response?.status ?? (res as any)?.error?.statusCode;
      if (status && status >= 400) {
        throw new Error(
          (res as any)?.error?.message || "Failed to update Library",
        );
      }

      await mutate({ saved: next }, false);
      showToast({
        type: "success",
        message: next ? "Added to your Library" : "Removed from your Library",
      });
      return next;
    } catch (error: any) {
      setIsSaved(previous);
      showToast({
        type: "error",
        message: error?.message || "Could not update your Library",
      });
      return previous;
    } finally {
      setIsUpdating(false);
    }
  }, [storyId, isUpdating, isSaved, mutate]);

  return {
    isSaved,
    isUpdating,
    toggleBookmark,
    mutate,
  };
}
