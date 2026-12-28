"use client";

import { Recommendations } from "@/components/reusables/AuthorFollowing";
import { AnimatePresence } from "framer-motion";
import { useSponsoredSlot } from "@/components/reusables/SponsoredCard";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/AppLink";
import { useMemo, useEffect, useState } from "react";
import {
  GenreButton,
  StoryGroup,
  StoriesCarousel,
} from "@/components/reusables";
import GenreSection from "./GenreSection";
import { Magnetik_Medium, Magnetik_Bold, Magnetik_Regular } from "@/lib/font";
import { Search, Trophy, RefreshCw, AlertCircle } from "lucide-react";
import { useGenres } from "@/src/hooks/useGenres";
import { useStoriesFilterStore } from "@/src/stores/useStoriesFilterStore";
import { useUserStore } from "@/src/stores/useUserStore";
import { Avatar } from "@heroui/avatar";
import {
  useOnlyOnStorytimeStories,
  useRecentlyAddedStories,
  useTrendingStories,
  usePopularStories,
} from "@/src/hooks/useStoryCategories";
import { useStories } from "@/src/hooks/useStories";
import { useOnlineStatus } from "@/src/hooks/useOnlineStatus";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { useStateCachedFetch } from "@/src/hooks/useStateCachedFetch";
import { useRoutePrefetch } from "@/src/hooks/useStateCachePrefetch";
import { APP_CACHE_KEYS } from "@/src/stores/dataCacheKeys";
import { StoryRowSkeleton } from "@/components/skeletons/AppSkeletons";

// Stable cache keys for the home-screen lists. Centralised in
// `@/src/stores/dataCacheKeys` so the global AppDataPreloader and
// the home view agree on the same keys. Re-exported under the
// historical name for any external importers.
export const HOME_CACHE_KEYS = {
  exclusive: APP_CACHE_KEYS.homeExclusive,
  recent: APP_CACHE_KEYS.homeRecent,
  trending: APP_CACHE_KEYS.homeTrending,
  popular: APP_CACHE_KEYS.homePopular,
  genres: APP_CACHE_KEYS.homeGenres,
} as const;

const HomeView = () => {
  const { user } = useUserStore();
  const isOnline = useOnlineStatus();
  const { selectedGenres, toggleGenre } = useStoriesFilterStore();
  const [hasMounted, setHasMounted] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Warm-start caches - they may already have data from a prior
  // session, in which case the view can render without waiting on
  // the network. Each hook's SWR call still fires in the background.
  const exclusiveCache = useStateCachedFetch<any[]>(HOME_CACHE_KEYS.exclusive);
  const recentCache = useStateCachedFetch<any[]>(HOME_CACHE_KEYS.recent);
  const trendingCache = useStateCachedFetch<any[]>(HOME_CACHE_KEYS.trending);
  const popularCache = useStateCachedFetch<any[]>(HOME_CACHE_KEYS.popular);
  const genresCache = useStateCachedFetch<string[]>(HOME_CACHE_KEYS.genres);

  // Prefetch the most-likely-next routes the user will hit from home.
  useRoutePrefetch([
    "/search",
    "/library",
    "/pen",
    "/premium",
    "/category/popular",
    "/category/trending",
    "/category/recently-added",
  ]);

  const { genres: apiGenres, isLoading: genresLoading } = useGenres();
  // Show cached genres immediately while the network fetch is in
  // flight; once the API returns, prefer the fresh value and write
  // it back to the cache.
  useEffect(() => {
    if (apiGenres && apiGenres.length > 0) genresCache.writeBack(apiGenres);
  }, [apiGenres, genresCache]);
  const genres = useMemo(
    () => apiGenres ?? (hasMounted ? genresCache.cachedValue : undefined) ?? [],
    [apiGenres, hasMounted, genresCache.cachedValue],
  );

  // Clear filters on mount/reload
  useEffect(() => {
    useStoriesFilterStore.getState().clearGenres();
  }, []);

  // Sort genres: selected ones first, then alphabetical
  const sortedGenres = useMemo(() => {
    return [...genres].sort((a, b) => {
      const aSelected = selectedGenres.includes(a);
      const bSelected = selectedGenres.includes(b);

      if (aSelected && !bSelected) return -1;
      if (!aSelected && bSelected) return 1;
      return a.localeCompare(b);
    });
  }, [genres, selectedGenres]);

  // Get filtered stories only when genres are selected
  const { stories: filteredStories, isLoading: filteredLoading } = useStories({
    limit: 50,
    genre: selectedGenres.length > 0 ? selectedGenres[0] : undefined,
    enabled: selectedGenres.length > 0,
  });

  // Fetch stories by category using dedicated endpoints
  const {
    stories: rawExclusiveStories,
    isLoading: exclusiveLoading,
    error: exclusiveError,
    mutate: mutateExclusive,
    loadMore: loadMoreExclusive,
    hasMore: hasMoreExclusive,
    isLoadingMore: isLoadingMoreExclusive,
  } = useOnlyOnStorytimeStories({
    limit: 10,
  });

  // Warm-start: keep the cache populated whenever the live fetch
  // resolves. This way a hard reload / cold start lands on a
  // populated list instead of a skeleton.
  useEffect(() => {
    if (rawExclusiveStories && rawExclusiveStories.length > 0) {
      exclusiveCache.writeBack(rawExclusiveStories);
    }
  }, [rawExclusiveStories, exclusiveCache]);
  const exclusiveStories = useMemo(
    () =>
      (
        rawExclusiveStories ??
        (hasMounted ? exclusiveCache.cachedValue : undefined) ??
        []
      ).filter((s: any) => s.onlyOnStorytime === true),
    [rawExclusiveStories, hasMounted, exclusiveCache.cachedValue],
  );
  const {
    stories: recentStories,
    isLoading: recentLoading,
    error: recentError,
    mutate: mutateRecent,
    loadMore: loadMoreRecent,
    hasMore: hasMoreRecent,
    isLoadingMore: isLoadingMoreRecent,
  } = useRecentlyAddedStories({
    limit: 10,
  });
  useEffect(() => {
    if (recentStories && recentStories.length > 0) {
      recentCache.writeBack(recentStories);
    }
  }, [recentStories, recentCache]);
  const {
    stories: trendingStories,
    isLoading: trendingLoading,
    error: trendingError,
    mutate: mutateTrending,
    loadMore: loadMoreTrending,
    hasMore: hasMoreTrending,
    isLoadingMore: isLoadingMoreTrending,
  } = useTrendingStories({
    limit: 10,
  });
  useEffect(() => {
    if (trendingStories && trendingStories.length > 0) {
      trendingCache.writeBack(trendingStories);
    }
  }, [trendingStories, trendingCache]);
  const {
    stories: popularStoriesData,
    isLoading: popularLoading,
    error: popularError,
    mutate: mutatePopular,
    loadMore: loadMorePopular,
    hasMore: hasMorePopular,
    isLoadingMore: isLoadingMorePopular,
  } = usePopularStories({
    limit: 10,
  });
  useEffect(() => {
    if (popularStoriesData && popularStoriesData.length > 0) {
      popularCache.writeBack(popularStoriesData);
    }
  }, [popularStoriesData, popularCache]);

  // Sort popular stories by popularityScore descending
  const popularStories = useMemo(() => {
    const source =
      popularStoriesData ??
      (hasMounted ? popularCache.cachedValue : undefined) ??
      [];
    if (!source.length) return [];
    return [...source].sort(
      (a: any, b: any) => (b.popularityScore || 0) - (a.popularityScore || 0),
    );
  }, [popularStoriesData, hasMounted, popularCache.cachedValue]);

  // Effective lists: live data preferred, cached fallback otherwise.
  const effectiveRecent = useMemo(() => {
    const base = recentStories.length
      ? recentStories
      : ((hasMounted ? recentCache.cachedValue : undefined) ?? []);
    return freeOnly ? base.filter((s: any) => !s.onlyOnStorytime) : base;
  }, [recentStories, hasMounted, recentCache.cachedValue, freeOnly]);

  const effectiveTrending = useMemo(() => {
    const base = trendingStories.length
      ? trendingStories
      : ((hasMounted ? trendingCache.cachedValue : undefined) ?? []);
    return freeOnly ? base.filter((s: any) => !s.onlyOnStorytime) : base;
  }, [trendingStories, hasMounted, trendingCache.cachedValue, freeOnly]);

  const effectivePopular = useMemo(() => {
    return freeOnly
      ? popularStories.filter((s: any) => !s.onlyOnStorytime)
      : popularStories;
  }, [popularStories, freeOnly]);

  const slot = useSponsoredSlot(
    "home",
    !selectedGenres.length && !freeOnly && exclusiveStories.length > 0,
    isOnline,
  );
  const card = slot?.kind === "card" ? slot.content : null;
  const recentAd = effectiveRecent.length ? card : null;
  const trendingAd = !recentAd && effectiveTrending.length ? card : null;
  const popularAd = !recentAd && !trendingAd ? card : null;
  const strip = (
    <AnimatePresence>{slot?.kind === "strip" && slot.content}</AnimatePresence>
  );

  // Memoize story sections to prevent whole view re-render
  const RecentStoriesSection = useMemo(() => {
    if (!effectiveRecent.length) {
      return recentLoading ? <StoryRowSkeleton /> : null;
    }
    return (
      <StoryGroup
        title="Recently Added Stories"
        stories={effectiveRecent}
        sponsor={recentAd}
        categorySlug="recently-added"
        onLoadMore={loadMoreRecent}
        hasMore={hasMoreRecent}
        isLoadingMore={isLoadingMoreRecent}
      />
    );
  }, [
    recentAd,
    effectiveRecent,
    recentLoading,
    hasMoreRecent,
    isLoadingMoreRecent,
    loadMoreRecent,
  ]);

  const TrendingStoriesSection = useMemo(() => {
    if (!effectiveTrending.length) {
      return trendingLoading ? <StoryRowSkeleton /> : null;
    }
    return (
      <StoryGroup
        title="Trending Now"
        stories={effectiveTrending}
        sponsor={trendingAd}
        categorySlug="trending"
        onLoadMore={loadMoreTrending}
        hasMore={hasMoreTrending}
        isLoadingMore={isLoadingMoreTrending}
      />
    );
  }, [
    trendingAd,
    effectiveTrending,
    trendingLoading,
    hasMoreTrending,
    isLoadingMoreTrending,
    loadMoreTrending,
  ]);

  const PopularStoriesSection = useMemo(() => {
    if (!effectivePopular.length) {
      return popularLoading ? <StoryRowSkeleton /> : null;
    }
    return (
      <StoryGroup
        title="Popular This Week"
        stories={effectivePopular}
        sponsor={popularAd}
        categorySlug="popular"
        onLoadMore={loadMorePopular}
        hasMore={hasMorePopular}
        isLoadingMore={isLoadingMorePopular}
      />
    );
  }, [
    popularAd,
    effectivePopular,
    popularLoading,
    hasMorePopular,
    isLoadingMorePopular,
    loadMorePopular,
  ]);

  if (!isOnline) {
    return <OfflineIndicator />;
  }

  return (
    <div className="relative space-y-4 px-4 md:px-6 lg:px-8 pt-4 min-h-screen bg-accent-shade-1">
      <div className="relative flex justify-between items-center py-2 bg-accent-shade-1">
        <div className="flex items-center gap-3">
          <Link href="/profile" aria-label="Go to profile">
            <Avatar
              src={user?.avatar || user?.profilePicture}
              name={user?.penName || "User"}
              size="md"
              className="cursor-pointer"
              classNames={{
                base: "bg-complimentary-shade-1",
                name: `${Magnetik_Bold.className} text-white`,
              }}
              showFallback
              fallback={
                <img
                  src="/images/storytime-fallback.png"
                  alt="fallback"
                  className="w-full h-full object-cover"
                />
              }
            />
          </Link>
          <div className="flex items-center gap-1">
            <span
              className={`text-lg font-medium ${Magnetik_Medium.className}`}
            >
              Hi{" "}
              <span
                className={`text-primary font-bold ${Magnetik_Bold.className}`}
              >
                {user?.penName || user?.firstName || "Reader"}
              </span>
            </span>
            <span className="text-xl">👋</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/community"
            aria-label="Community and Leaderboard"
            className={`inline-flex items-center gap-1.5 rounded-full bg-white border border-light-grey-2 px-3 py-2 text-xs text-primary-colour hover:border-complimentary-colour transition-colors ${Magnetik_Medium.className}`}
          >
            <Trophy className="w-4 h-4 text-complimentary-colour" />
            <span className="hidden sm:inline">Community</span>
          </Link>
          <Link href="/search" aria-label="Search stories">
            <Button
              variant="ghost"
              aria-label="Search stories"
              className="p-2 rounded-full text-secondary bg-accent-shade-2"
            >
              <Search className="w-6 h-6 text-complimentary-colour" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Introductory headline & statement (Checklist A.1) */}
      <section className="bg-gradient-to-br from-[#FFF4E6] to-[#FFE7C7] px-4 md:px-6 py-4 md:py-5 border border-[#F3D9B5] rounded-2xl">
        <h1
          className={`text-lg md:text-2xl text-[#361B17] leading-snug ${Magnetik_Bold.className}`}
        >
          Your next favourite story starts here
        </h1>
        <p
          className={`mt-1 text-xs md:text-sm text-[#5A3528] leading-relaxed ${Magnetik_Regular.className}`}
        >
          <span className={Magnetik_Medium.className}>
            Discover stories across different genres.
          </span>{" "}
          Home to budding authors and readers.
        </p>
      </section>

      {hasMounted && isOnline && !selectedGenres.length && (
        <Recommendations freeOnly={freeOnly} />
      )}

      {/* Only on Storytime - Carousel (hidden when Free-to-Read filter is active) */}
      {!selectedGenres.length &&
        !freeOnly &&
        ((exclusiveLoading && exclusiveStories.length === 0) ||
          exclusiveStories.length > 0) && (
          <div className="">
            <div className="flex justify-between items-center mb-2 h-fit">
              <h2 className={`body-text-small-medium-auto primary-colour`}>
                Only on Storytime
              </h2>
              <Link href={`/category/only-on-storytime`}>
                <Button
                  variant="ghost"
                  className={`text-grey-2 body-text-smallest-medium-auto`}
                >
                  See more
                </Button>
              </Link>
            </div>

            {exclusiveLoading && exclusiveStories.length === 0 ? (
              <div className="relative rounded-xl h-52 md:h-80 animate-pulse bg-accent-colour" />
            ) : (
              <StoriesCarousel
                stories={exclusiveStories.slice(0, 5)}
                sponsor={slot?.kind === "carousel" ? slot.content : null}
                autoPlay={true}
                autoPlayInterval={5000}
                showControls={true}
                showDots={true}
              />
            )}
          </div>
        )}

      {/* Genre Pick */}
      <div className="top-[72px] z-40 sticky mb-6 py-2 bg-accent-shade-1">
        <div className="flex justify-between items-center">
          <h2 className={`body-text-small-medium-auto primary-colour`}>
            Genre Pick
          </h2>

          <Link href={`/all-genres`}>
            <Button
              variant="ghost"
              className={`text-grey-2 body-text-smallest-medium-auto`}
            >
              See all
            </Button>
          </Link>
        </div>

        <div className="relative">
          {genresLoading && genres.length === 0 ? (
            <div className="flex gap-3 pb-2 overflow-x-hidden">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="flex-shrink-0 rounded-lg w-24 h-10 animate-pulse bg-accent-colour"
                />
              ))}
            </div>
          ) : (
            <div className="flex gap-3 pb-2 overflow-x-auto scroll-smooth snap-mandatory snap-x scrollbar-hide">
              <button
                type="button"
                aria-pressed={freeOnly}
                onClick={() => setFreeOnly((prev) => !prev)}
                className={`relative flex-shrink-0 snap-start rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 ${Magnetik_Medium.className} ${
                  freeOnly
                    ? "bg-primary-colour text-white border border-primary-colour shadow-md"
                    : "bg-[#FFEBD0] text-[#361B17] border border-[#F3D9B5] hover:bg-[#F8DEC0]"
                }`}
              >
                {freeOnly && (
                  <span
                    className="-top-1 -right-1 absolute flex justify-center items-center bg-white border-2 border-primary-colour rounded-full w-4 h-4"
                    aria-hidden
                  >
                    <svg
                      width="9"
                      height="9"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M20 6L9 17L4 12"
                        stroke="#361B17"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
                <span>Free to Read</span>
              </button>
              {sortedGenres.map((genre: string) => (
                <GenreButton
                  key={genre}
                  genre={genre}
                  isSelected={selectedGenres.includes(genre)}
                  onClick={() => toggleGenre(genre)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Story Sections */}
      <div className="space-y-4 pb-20 md:pb-6">
        {selectedGenres.length > 0 ? (
          <>
            {/* Show filtered results - separate section for each selected genre */}
            {selectedGenres.map((genre, index) => (
              <GenreSection
                key={genre}
                genre={genre}
                sponsor={index === 0 ? card : null}
              />
            ))}

            {strip}
            {/* Show clear filters button if needed */}
            <div className="flex justify-center pt-4">
              <Button
                variant="secondary"
                onClick={() => useStoriesFilterStore.getState().clearGenres()}
                className={`${Magnetik_Medium.className}`}
              >
                Clear filters
              </Button>
            </div>
          </>
        ) : (
          <>
            {/* Show retry card if feeds failed and no cached stories are available */}
            {!recentLoading &&
              !trendingLoading &&
              !popularLoading &&
              effectiveRecent.length === 0 &&
              effectiveTrending.length === 0 &&
              effectivePopular.length === 0 &&
              Boolean(
                recentError || trendingError || popularError || exclusiveError,
              ) && (
                <div className="space-y-3 bg-white p-6 border border-light-grey-2 rounded-2xl text-center">
                  <AlertCircle className="mx-auto w-8 h-8 text-complimentary-colour" />
                  <p
                    className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
                  >
                    Couldn&apos;t load stories right now
                  </p>
                  <p
                    className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
                  >
                    The network connection may be slow or unstable. Tap below to
                    try again.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void mutateExclusive();
                      void mutateRecent();
                      void mutateTrending();
                      void mutatePopular();
                    }}
                    className={`inline-flex items-center gap-2 rounded-full bg-complimentary-colour text-white px-5 py-2.5 text-xs hover:opacity-95 transition-opacity ${Magnetik_Medium.className}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Try Again</span>
                  </button>
                </div>
              )}

            {/* Show all stories when no filters - using memoized sections */}
            {RecentStoriesSection}
            {strip}
            {TrendingStoriesSection}
            {PopularStoriesSection}
          </>
        )}
      </div>
    </div>
  );
};

export default HomeView;
