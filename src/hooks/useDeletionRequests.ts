import React from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { showToast } from "@/lib/showNotification";
import { getApiErrorMessage } from "@/lib/apiError";

export type DeletionRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export interface UserDeletionRequest {
  id: string;
  storyId: string;
  reason: string | null;
  status: DeletionRequestStatus;
  rejectionReason: string | null;
  requestedAt: string;
  reviewedAt: string | null;
  story: {
    id: string;
    title: string;
    imageUrl?: string | null;
    storyStatus?: string;
    genres?: string[];
  } | null;
}

const DELETION_REQUESTS_KEY = "/stories/my-deletion-requests";

export function useDeletionRequests(enabled = true) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)();
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  const { data, error, isLoading, mutate } = useSWR<UserDeletionRequest[]>(
    enabled && isAuthenticated ? DELETION_REQUESTS_KEY : null,
    async () => {
      const token = await ensureValidToken();
      if (!token) return [];
      const res = await fetch(`${getApiBaseUrl()}${DELETION_REQUESTS_KEY}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error("Failed to fetch deletion requests");
      }
      const json = await res.json();
      const list = json?.data ?? json;
      return Array.isArray(list) ? list : [];
    },
    { revalidateOnFocus: false },
  );

  const cancelRequest = async (requestId: string): Promise<boolean> => {
    setCancellingId(requestId);
    try {
      const token = await ensureValidToken();
      if (!token) {
        throw new Error("Please sign in to cancel this request");
      }
      const res = await fetch(
        `${getApiBaseUrl()}/stories/deletion-requests/${requestId}/cancel`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Failed to cancel deletion request");
      }

      showToast({
        type: "success",
        message: "Deletion request cancelled. Your story is visible again.",
      });

      await mutate();
      await globalMutate(
        (key) =>
          typeof key === "string" &&
          (key.startsWith("/stories/") ||
            key.startsWith("/users/reading-history") ||
            key.startsWith("/users/liked-stories") ||
            key.startsWith("/notifications")),
      );
      return true;
    } catch (err) {
      showToast({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to cancel deletion request. Please try again.",
        ),
      });
      return false;
    } finally {
      setCancellingId(null);
    }
  };

  const requests = data ?? [];
  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return {
    requests,
    pendingCount,
    isLoading,
    error,
    mutate,
    cancelRequest,
    cancellingId,
  };
}
