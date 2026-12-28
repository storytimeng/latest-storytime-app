"use client";
import { ScrollShadow } from "@heroui/scroll-shadow";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import React from "react";
import { AnimatePresence } from "framer-motion";
import { Magnetik_Bold } from "@/lib/font";
import { cn } from "@/lib/utils";
import StoryCard, { type StoryCardData } from "./storyCard";
import { useCoverLookahead } from "@/src/hooks/useCoverLookahead";
import { Link } from "@/components/AppLink";
import { rewriteForCapacitor } from "@/lib/linkRewrite";

interface StoryGroupProps {
  sponsor?: React.ReactNode;
  title?: string;
  stories: StoryCardData[];
  showSeeAll?: boolean;
  categorySlug?: string;
  className?: string;
  containerClassName?: string;
  scrollClassName?: string;
  cardClassName?: string;
  layout?: "horizontal" | "grid";
  // Infinite scroll props
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

const StoryGroup = React.memo(
  ({
    title,
    stories,
    sponsor,
    showSeeAll = true,
    categorySlug,
    className,
    containerClassName,
    scrollClassName,
    cardClassName,
    layout = "horizontal",
    onLoadMore,
    hasMore = false,
    isLoadingMore = false,
  }: StoryGroupProps) => {
    const router = useRouter();
    const { ref: scrollRef, until } = useCoverLookahead(
      layout === "horizontal" ? (stories?.length ?? 0) : 0,
      hasMore && !isLoadingMore ? onLoadMore : undefined,
    );
    if (!stories || stories.length === 0) {
      return (
        <div className={cn("px-4", className)}>
          {title && (
            <div className="flex items-center justify-between mb-4">
              <h2
                className={`text-xl font-bold text-black ${Magnetik_Bold.className}`}
              >
                {title}
              </h2>
              {showSeeAll && (
                <Button
                  variant="ghost"
                  className={`text-grey-2 body-text-smallest-medium-auto`}
                >
                  See all
                </Button>
              )}
            </div>
          )}
          <p className="text-muted-foreground">No stories available</p>
        </div>
      );
    }

    const handleStoryCardClick = (storyId: string | number) => {
      router.push(rewriteForCapacitor(`/story/${storyId}`));
    };

    return (
      <div className={cn("", className)}>
        {title && (
          <div className="flex items-center justify-between mb-2">
            <h2 className={`body-text-small-medium-auto text-black`}>
              {title}
            </h2>

            {showSeeAll && categorySlug && (
              <Link prefetch={true} href={`/category/${categorySlug}`}>
                <Button
                  variant="ghost"
                  className={`text-grey-2 body-text-smallest-medium-auto`}
                >
                  See all
                </Button>
              </Link>
            )}
          </div>
        )}

        {layout === "horizontal" ? (
          <div className="relative" aria-busy={isLoadingMore}>
            <ScrollShadow
              ref={scrollRef}
              orientation="horizontal"
              size={20}
              hideScrollBar={false}
              isEnabled={true}
              visibility="auto"
              className={cn("w-full scrollbar-hide", scrollClassName)}
            >
              <div
                data-cover-row
                className={cn("flex gap-4", containerClassName)}
              >
                {stories.map((story, index) => (
                  <React.Fragment key={story.id}>
                    {index === Math.min(3, stories.length - 1) &&
                      stories.length > 1 && (
                        <AnimatePresence>{sponsor}</AnimatePresence>
                      )}
                    <StoryCard
                      eagerCover={index < until}
                      story={story}
                      className={cardClassName}
                      onClick={handleStoryCardClick}
                    />
                  </React.Fragment>
                ))}
                {stories.length === 1 && (
                  <AnimatePresence>{sponsor}</AnimatePresence>
                )}
              </div>
            </ScrollShadow>
            {isLoadingMore && (
              <span
                role="status"
                aria-label="Loading more stories"
                className="pointer-events-none absolute top-10 right-2 size-5 rounded-full border-2 border-complimentary-colour border-t-transparent motion-safe:animate-spin"
              />
            )}
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4",
              containerClassName,
            )}
          >
            {stories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                className={cn("w-full", cardClassName)}
                onClick={handleStoryCardClick}
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);

StoryGroup.displayName = "StoryGroup";

export default StoryGroup;
