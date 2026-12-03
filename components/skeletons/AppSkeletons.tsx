import React from "react";

export function StoryCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="w-full h-44 md:h-48 rounded-lg bg-accent-colour animate-pulse" />
      <div className="w-3/4 h-4 rounded bg-accent-colour animate-pulse" />
      <div className="w-1/2 h-3 rounded bg-accent-colour animate-pulse" />
    </div>
  );
}

export function StoryRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="w-44 h-5 rounded bg-accent-colour animate-pulse" />
        <div className="w-14 h-4 rounded bg-accent-colour animate-pulse" />
      </div>
      <div className="flex gap-3 overflow-x-hidden">
        {Array.from({ length: count }).map((_, i) => (
          <StoryCardSkeleton
            key={i}
            className="flex-shrink-0 w-36 md:w-44"
          />
        ))}
      </div>
    </div>
  );
}

export function StoryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="gap-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <StoryCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div className="min-h-screen px-4 md:px-6 lg:px-8 pt-4 pb-20 space-y-5 bg-accent-shade-1">
      <div className="flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent-colour animate-pulse" />
          <div className="w-32 h-5 rounded bg-accent-colour animate-pulse" />
        </div>
        <div className="w-10 h-10 rounded-full bg-accent-colour animate-pulse" />
      </div>

      <div className="w-full h-20 rounded-xl bg-accent-colour animate-pulse" />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="w-36 h-5 rounded bg-accent-colour animate-pulse" />
          <div className="w-14 h-4 rounded bg-accent-colour animate-pulse" />
        </div>
        <div className="w-full h-52 md:h-80 rounded-xl bg-accent-colour animate-pulse" />
      </div>

      <div className="space-y-2">
        <div className="w-28 h-5 rounded bg-accent-colour animate-pulse" />
        <div className="flex gap-3 overflow-x-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-24 h-10 rounded-lg bg-accent-colour animate-pulse"
            />
          ))}
        </div>
      </div>

      <div className="space-y-5">
        <StoryRowSkeleton />
        <StoryRowSkeleton />
        <StoryRowSkeleton />
      </div>
    </div>
  );
}

export function LibraryPageSkeleton() {
  return (
    <div className="min-h-screen bg-accent-shade-1 pb-20">
      <div className="px-4 pt-4 pb-3 space-y-4">
        <div className="w-28 h-6 mx-auto rounded bg-accent-colour animate-pulse" />
        <div className="flex gap-6 border-b border-light-grey-2 pb-3">
          <div className="w-20 h-4 rounded bg-accent-colour animate-pulse" />
          <div className="w-24 h-4 rounded bg-accent-colour animate-pulse" />
          <div className="w-24 h-4 rounded bg-accent-colour animate-pulse" />
        </div>
      </div>
      <div className="px-4 pt-2">
        <StoryGridSkeleton count={6} />
      </div>
    </div>
  );
}

export function PenPageSkeleton() {
  return (
    <div className="space-y-6 mx-auto px-4 md:px-6 lg:px-8 pt-6 pb-20 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl min-h-screen bg-accent-shade-1">
      <div className="w-full h-36 rounded-2xl bg-accent-colour animate-pulse" />
      <div className="flex items-center justify-between">
        <div className="w-28 h-5 rounded bg-accent-colour animate-pulse" />
        <div className="w-16 h-4 rounded bg-accent-colour animate-pulse" />
      </div>
      <StoryGridSkeleton count={4} />
    </div>
  );
}

export function MyStoriesPageSkeleton() {
  return (
    <div className="min-h-screen bg-accent-shade-1 px-4 md:px-6 lg:px-8 pt-4 pb-20 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="w-6 h-6 rounded bg-accent-colour animate-pulse" />
        <div className="w-28 h-5 rounded bg-accent-colour animate-pulse" />
        <div className="w-6 h-6" />
      </div>
      <div className="flex gap-6 border-b border-light-grey-2 pb-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="w-16 h-4 rounded bg-accent-colour animate-pulse"
          />
        ))}
      </div>
      <StoryGridSkeleton count={8} />
    </div>
  );
}

export function NotificationsListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-4 bg-accent-shade-2/50 rounded-xl border border-accent-colour"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-accent-colour animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="w-2/3 h-4 rounded bg-accent-colour animate-pulse" />
                <div className="w-12 h-3 rounded bg-accent-colour animate-pulse" />
              </div>
              <div className="w-full h-3 rounded bg-accent-colour animate-pulse" />
              <div className="w-4/5 h-3 rounded bg-accent-colour animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function NotificationsPageSkeleton() {
  return (
    <div className="min-h-screen bg-accent-shade-1 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-4 pb-20 space-y-4">
      <div className="h-16 rounded-xl bg-accent-colour animate-pulse" />
      <NotificationsListSkeleton count={6} />
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="min-h-screen bg-accent-shade-1">
      <div className="px-4 md:px-6 pt-4 pb-20 bg-primary-colour">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="w-24 h-5 mx-auto rounded bg-white/20 animate-pulse" />
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 animate-pulse" />
            <div className="space-y-2 flex-1">
              <div className="w-40 h-5 rounded bg-white/20 animate-pulse" />
              <div className="w-28 h-3 rounded bg-white/20 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 md:px-6 -mt-12 max-w-3xl mx-auto space-y-6">
        <div className="h-24 rounded-xl bg-white shadow-lg p-4 flex items-center justify-around">
          <div className="w-20 h-14 rounded bg-accent-colour animate-pulse" />
          <div className="w-20 h-14 rounded bg-accent-colour animate-pulse" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-10 rounded-lg bg-accent-colour animate-pulse"
            />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 rounded-xl bg-accent-colour animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SearchPageSkeleton() {
  return (
    <div className="min-h-screen bg-accent-shade-1 p-4 space-y-4">
      <div className="w-full h-11 rounded-full bg-accent-colour animate-pulse" />
      <div className="flex gap-2 overflow-x-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex-shrink-0 w-20 h-8 rounded-full bg-accent-colour animate-pulse"
          />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-lg bg-accent-colour animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

export function AllGenresPageSkeleton() {
  return (
    <div className="min-h-screen px-4 pt-4 pb-20 bg-accent-shade-1 space-y-6">
      <div className="w-28 h-6 mx-auto rounded bg-accent-colour animate-pulse" />
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="h-32 bg-accent-colour animate-pulse rounded-lg"
          />
        ))}
      </div>
    </div>
  );
}
