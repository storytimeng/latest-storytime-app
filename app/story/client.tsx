"use client";

import { Suspense, lazy } from "react";
import { useSearchParams } from "next/navigation";
import { GuestReader } from "@/components/ReaderInsights";
import { Skeleton } from "@heroui/skeleton";

// Lazy load ReadStoryView
const ReadStoryView = lazy(() =>
  import("@/views/app/story/readStoryView").then((mod) => ({
    default: mod.ReadStoryView,
  })),
);

// Lazy load SingleStory (Details View)
const SingleStory = lazy(() =>
  import("@/views").then((mod) => ({ default: mod.SingleStory })),
);

export default function StoryClientPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const mode = searchParams.get("mode");

  if (!id) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-accent-shade-1">
        <p className="text-primary">Please select a story to view.</p>
      </div>
    );
  }

  if (mode === "preview" && /^[\w-]+$/.test(id)) {
    return <GuestReader key={id} story={id} />;
  }

  // Render Reader Mode if mode=read
  if (mode === "read") {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen p-4 space-y-4 bg-accent-shade-1">
            <Skeleton className="w-full h-12 rounded-lg" />
            <Skeleton className="w-full rounded-lg h-96" />
          </div>
        }
      >
        <ReadStoryView storyId={id} />
      </Suspense>
    );
  }

  // Default: Render Story Details
  return (
    <Suspense
      fallback={
        <div className="min-h-screen p-4 space-y-4 bg-accent-shade-1">
          <Skeleton className="w-full h-64 rounded-lg" />
          <Skeleton className="w-full h-32 rounded-lg" />
          <Skeleton className="w-3/4 h-8 rounded-lg" />
        </div>
      }
    >
      <SingleStory storyId={id} />
    </Suspense>
  );
}
