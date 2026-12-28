"use client";
import { useState } from "react";
import useSWR from "swr";
import { Link } from "@/components/AppLink";
import { client } from "@/src/client/client.gen";
import { useUserStore } from "@/src/stores/useUserStore";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import { showToast } from "@/lib/showNotification";

type Writer = { id: string; name: string; storyId?: string; title?: string };
function useFollowing() {
  const id = useUserStore((s) => s.user?.id);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  return useSWR(signedIn && id ? ["following", id] : null, async () => {
    const res = await client.get({ url: "/users/following" });
    if (res.error) throw Error();
    const body = res.data as {
      authors: Writer[];
      data?: { authors: Writer[] };
    };
    return (body.data ?? body).authors;
  });
}

export function FollowButton({ authorId }: { authorId: string }) {
  const { data, mutate, error } = useFollowing();
  const [busy, setBusy] = useState(false);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const open = useAuthModalStore((s) => s.openModal);
  const following = data?.some((writer) => writer.id === authorId);
  async function toggle() {
    if (!signedIn) return open("login");
    if (error) {
      await mutate();
      return;
    }
    setBusy(true);
    try {
      const url = "/users/following/" + authorId;
      const result = following
        ? await client.delete({ url })
        : await client.put({ url });
      if (result.error) throw Error();
      await mutate();
      showToast({
        type: "success",
        message: following
          ? "Author unfollowed"
          : "Following author. Find them in Library.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Could not update followed authors. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      className="rounded-full border border-current/30 px-4 py-2 text-sm font-medium"
      type="button"
      aria-pressed={!!following}
      disabled={busy || (signedIn && !data && !error)}
      onClick={toggle}
    >
      {busy
        ? "Saving..."
        : error
          ? "Retry following list"
          : following
            ? "Unfollow"
            : "Follow author"}
    </button>
  );
}

export function FollowedAuthors() {
  const { data, error, mutate } = useFollowing();
  return (
    <details className="mx-4 md:mx-6 lg:mx-8 mb-4 rounded-2xl border border-light-grey-2 bg-white px-4 text-primary-colour">
      <summary className="cursor-pointer font-semibold py-4">
        Authors you follow {data && "(" + data.length + ")"}
      </summary>
      {error ? (
        <button className="pb-4 underline" onClick={() => mutate()}>
          Retry loading authors
        </button>
      ) : !data ? (
        <p className="pb-4">Loading authors...</p>
      ) : !data.length ? (
        <p className="text-sm pb-4">
          Select Follow author on a story to see their latest work here.
        </p>
      ) : (
        data.map((writer) => (
          <div
            key={writer.id}
            className="flex items-center justify-between gap-3 border-t py-3"
          >
            <div className="min-w-0">
              <strong className="block truncate">{writer.name}</strong>
              {writer.storyId && (
                <Link
                  href={"/story/" + writer.storyId}
                  className="block text-sm underline truncate"
                >
                  {writer.title}
                </Link>
              )}
            </div>
            <FollowButton authorId={writer.id} />
          </div>
        ))
      )}
    </details>
  );
}
