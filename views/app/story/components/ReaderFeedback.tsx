"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { client } from "@/src/client/client.gen";

type Rating = { userRating: number | null };
const week = 7 * 86400000;

export function ReaderFeedback({
  storyId,
  userId,
  onComment,
}: {
  storyId: string;
  userId: string;
  onComment: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "saving" | "error" | "saved" | "closed"
  >("idle");
  const key = "feedback:" + userId + ":" + storyId;
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        if (Number(localStorage.getItem(key)) > Date.now() - week) return;
      } catch {
        /* Storage disabled */
      }
      setVisible(true);
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [key]);
  const { data, mutate } = useSWR(
    visible ? `story-rating-${storyId}-${userId}` : null,
    async () => {
      const result = await client.get({
        url: "/stories/" + storyId + "/rating",
      });
      const body = result.data as Rating & { data?: Rating };
      return body?.data ?? body;
    },
  );
  useEffect(() => {
    if (!visible || !data) return;
    try {
      localStorage.setItem(key, String(Date.now()));
    } catch {
      /* Storage disabled */
    }
  }, [visible, data, key]);
  async function rate(rating: number) {
    setStatus("saving");
    try {
      const result = await client.post({
        url: "/stories/" + storyId + "/rate",
        headers: { "Content-Type": "application/json" },
        body: { rating },
      });
      if (result.error || !result.response.ok) throw new Error();
      setStatus("saved");
      await mutate();
    } catch {
      setStatus("error");
    }
  }
  return (
    <div ref={ref} className="min-h-px">
      {visible && data && status !== "closed" && (
        <section className="rounded-2xl border border-current/20 p-4 mb-4">
          <p className="font-semibold" aria-live="polite">
            {status === "saved"
              ? "Thanks for rating!"
              : data.userRating
                ? "What stood out to you?"
                : "How would you rate this story?"}
          </p>
          {!data.userRating && status !== "saved" && (
            <div className="flex">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={status === "saving"}
                  onClick={() => rate(value)}
                  className="h-11 w-11 text-3xl hover:scale-110"
                  aria-label={value + " out of 5 stars"}
                >
                  &#9734;
                </button>
              ))}
            </div>
          )}
          {status === "error" && (
            <p role="alert">Could not save your rating. Please try again.</p>
          )}
          <div className="flex gap-5 text-sm">
            <button
              type="button"
              className="py-3 underline"
              onClick={() => {
                setStatus("closed");
                onComment();
              }}
            >
              Leave a comment
            </button>
            <button
              type="button"
              className="py-3"
              onClick={() => setStatus("closed")}
            >
              Dismiss
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
