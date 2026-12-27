"use client";

import React, { useState } from "react";
import { ModalHeader, ModalBody } from "@heroui/modal";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useUserAchievements } from "@/src/hooks/useUserAchievements";
import { useApiUserStats } from "@/src/hooks/useApiUserStats";
import { Skeleton } from "@heroui/skeleton";
import { ChevronLeft, Lock, Download, Award } from "lucide-react";
import { Button } from "@heroui/button";
import Image from "next/image";

const BADGE_MILESTONES: Array<{
  id: string;
  milestone: number;
  name: string;
  category: string;
  icon: string;
  color: string;
}> = [
  {
    id: "1_stories_read",
    milestone: 1,
    name: "Beginner",
    category: "beginner",
    icon: "📖",
    color: "from-amber-200 to-orange-200",
  },
  {
    id: "3_stories_read",
    milestone: 3,
    name: "Sparkler",
    category: "sparkler",
    icon: "✨",
    color: "from-amber-200 to-yellow-300",
  },
  {
    id: "5_stories_read",
    milestone: 5,
    name: "Seeker",
    category: "seeker",
    icon: "🧭",
    color: "from-sky-200 to-blue-200",
  },
  {
    id: "10_stories_read",
    milestone: 10,
    name: "Page Turner",
    category: "page_turner",
    icon: "📚",
    color: "from-orange-200 to-amber-300",
  },
  {
    id: "20_stories_read",
    milestone: 20,
    name: "Adventurer",
    category: "adventurer",
    icon: "🗺️",
    color: "from-amber-300 to-orange-300",
  },
  {
    id: "100_stories_read",
    milestone: 100,
    name: "Innocent",
    category: "innocent",
    icon: "🌟",
    color: "from-yellow-200 to-amber-300",
  },
  {
    id: "200_stories_read",
    milestone: 200,
    name: "Explorer",
    category: "explorer",
    icon: "🔍",
    color: "from-sky-200 to-indigo-200",
  },
  {
    id: "500_stories_read",
    milestone: 500,
    name: "Magician",
    category: "magician",
    icon: "🪄",
    color: "from-purple-200 to-fuchsia-200",
  },
  {
    id: "1000_stories_read",
    milestone: 1000,
    name: "Creator",
    category: "creator",
    icon: "💎",
    color: "from-blue-200 to-cyan-200",
  },
  {
    id: "5000_stories_read",
    milestone: 5000,
    name: "Hero",
    category: "hero",
    icon: "🏆",
    color: "from-yellow-300 to-amber-400",
  },
  {
    id: "10000_stories_read",
    milestone: 10000,
    name: "Ruler",
    category: "ruler",
    icon: "👑",
    color: "from-purple-300 to-indigo-300",
  },
  {
    id: "20000_stories_read",
    milestone: 20000,
    name: "Legend",
    category: "dangerous",
    icon: "🔥",
    color: "from-orange-300 to-red-300",
  },
];

const formatBadgeTitle = (badge: any) => {
  const match = BADGE_MILESTONES.find((m) => m.id === badge.id);
  if (match) return match.name;
  return (
    badge.name ||
    String(badge.id || "")
      .replace(/[{}]/g, "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l: string) => l.toUpperCase())
  );
};

const getBadgeRule = (badge: any) => {
  const match =
    BADGE_MILESTONES.find((m) => m.id === badge.id) ||
    BADGE_MILESTONES.find((m) => m.milestone === badge.milestone);
  if (!match) return "Earned through reading activity";
  return `Read ${match.milestone.toLocaleString()} ${match.milestone === 1 ? "story" : "stories"}`;
};

const BadgeCard = ({
  badge,
  isLocked = false,
  onClick,
}: {
  badge: any;
  isLocked?: boolean;
  onClick?: () => void;
}) => {
  const match =
    BADGE_MILESTONES.find((m) => m.id === badge.id) ||
    BADGE_MILESTONES.find((m) => m.category === badge.category);
  const title = formatBadgeTitle(badge);
  const hasImage = Boolean(badge.imageUrl) && !isLocked;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`group flex flex-col items-center text-center rounded-2xl border p-3 transition-all duration-200 ${
        isLocked
          ? "bg-white/40 border-light-grey-2/70 opacity-65 cursor-default"
          : "bg-white border-light-grey-2 hover:border-complimentary-colour/60 hover:shadow-md cursor-pointer"
      }`}
    >
      {/* Badge Emblem - clean neutral surface for PNG artwork (no green background) */}
      <div
        className={`relative w-24 h-24 rounded-full flex items-center justify-center overflow-hidden border-2 ${
          hasImage
            ? "bg-[#FFF8F0] border-[#F2DEC6]"
            : isLocked
              ? "bg-black/5 border-light-grey-2 grayscale"
              : `bg-gradient-to-br ${match?.color || "from-amber-100 to-orange-200"} border-white shadow-sm`
        }`}
      >
        {hasImage ? (
          <Image
            src={badge.imageUrl}
            alt={title}
            fill
            sizes="96px"
            className="p-1.5 object-contain"
          />
        ) : (
          <span className="text-3xl select-none">
            {isLocked ? (
              <Lock size={22} className="text-primary-shade-3" />
            ) : (
              match?.icon || "🏅"
            )}
          </span>
        )}
      </div>

      <p
        className={`mt-2.5 text-sm text-primary-colour truncate w-full ${Magnetik_Bold.className}`}
      >
        {title}
      </p>
      <p
        className={`mt-0.5 text-[11px] text-primary-shade-4 leading-snug ${Magnetik_Regular.className}`}
      >
        {getBadgeRule(badge)}
      </p>
    </button>
  );
};

export const BadgesModal = () => {
  const { badges, isLoading } = useUserAchievements();
  const { stats } = useApiUserStats();
  const [selectedBadge, setSelectedBadge] = useState<any>(null);

  const storiesReadCount = Number(stats?.storiesRead ?? 0);

  const earnedBadges = Array.from(
    new Map(
      badges.map((badge: any) => {
        const cleanId = String(badge.id || "").replace(/[{}]/g, "");
        return [
          cleanId,
          {
            ...badge,
            id: cleanId,
            name: formatBadgeTitle({ ...badge, id: cleanId }),
          },
        ];
      }),
    ).values(),
  );

  const earnedIds = new Set(earnedBadges.map((b: any) => b.id));
  const upcomingBadges = BADGE_MILESTONES.filter((m) => !earnedIds.has(m.id));
  const nextMilestone = upcomingBadges[0] ?? null;
  const nextProgressPct = nextMilestone
    ? Math.min(
        100,
        Math.round((storiesReadCount / nextMilestone.milestone) * 100),
      )
    : 100;

  if (isLoading) {
    return (
      <>
        <ModalHeader className="flex flex-col gap-1">
          <h2 className={`text-xl ${Magnetik_Bold.className}`}>Badges</h2>
        </ModalHeader>
        <ModalBody className="pb-6">
          <div className="gap-3 grid grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="rounded-2xl h-40" />
            ))}
          </div>
        </ModalBody>
      </>
    );
  }

  if (selectedBadge) {
    const match =
      BADGE_MILESTONES.find((m) => m.id === selectedBadge.id) ||
      BADGE_MILESTONES.find((m) => m.category === selectedBadge.category);
    const hasImage = Boolean(selectedBadge.imageUrl);
    const obtainedDate = selectedBadge.earnedAt
      ? new Date(selectedBadge.earnedAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

    return (
      <>
        <ModalHeader className="flex items-center gap-2 pb-3 border-light-grey-2 border-b">
          <Button
            isIconOnly
            variant="light"
            size="sm"
            aria-label="Back to badges"
            onPress={() => setSelectedBadge(null)}
          >
            <ChevronLeft size={20} />
          </Button>
          <h2
            className={`text-lg text-primary-colour flex-1 truncate ${Magnetik_Bold.className}`}
          >
            {formatBadgeTitle(selectedBadge)}
          </h2>
        </ModalHeader>
        <ModalBody className="py-5 max-h-[68vh] overflow-y-auto">
          <div className="flex flex-col items-center space-y-5 text-center">
            <div
              className={`relative w-48 h-48 rounded-full flex items-center justify-center overflow-hidden border-4 shadow-md ${
                hasImage
                  ? "bg-[#FFF8F0] border-[#F2DEC6]"
                  : `bg-gradient-to-br ${match?.color || "from-amber-100 to-orange-200"} border-white`
              }`}
            >
              {hasImage ? (
                <Image
                  src={selectedBadge.imageUrl}
                  alt={formatBadgeTitle(selectedBadge)}
                  fill
                  sizes="192px"
                  className="p-3 object-contain"
                />
              ) : (
                <span className="text-7xl select-none">
                  {match?.icon || "🏅"}
                </span>
              )}
            </div>

            <div>
              <h3
                className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
              >
                {formatBadgeTitle(selectedBadge)}
              </h3>
              <p
                className={`text-sm text-primary-shade-4 mt-1 ${Magnetik_Regular.className}`}
              >
                {getBadgeRule(selectedBadge)}
              </p>
            </div>

            {obtainedDate && (
              <div className="bg-white px-4 py-3 border border-light-grey-2 rounded-xl w-full">
                <p
                  className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
                >
                  Earned on {obtainedDate}
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-1 w-full">
              <Button
                variant="bordered"
                className="flex-1 border-light-grey-2 text-primary-colour"
                onPress={() => setSelectedBadge(null)}
              >
                <span className={Magnetik_Medium.className}>Close</span>
              </Button>
              {selectedBadge.imageUrl && (
                <Button
                  className="flex-1 bg-primary-colour text-white"
                  startContent={<Download size={16} />}
                  onPress={() => {
                    window.open(
                      selectedBadge.imageUrl,
                      "_blank",
                      "noopener,noreferrer",
                    );
                  }}
                >
                  <span className={Magnetik_Medium.className}>Save Image</span>
                </Button>
              )}
            </div>
          </div>
        </ModalBody>
      </>
    );
  }

  return (
    <>
      <ModalHeader className="flex flex-col gap-0.5 pb-3 border-light-grey-2 border-b">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-complimentary-colour" />
          <h2
            className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
          >
            Badges
          </h2>
        </div>
        <p
          className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
        >
          {earnedBadges.length} of {BADGE_MILESTONES.length} earned
        </p>
      </ModalHeader>
      <ModalBody className="space-y-6 py-4 max-h-[68vh] overflow-y-auto">
        {/* Progress toward next milestone */}
        {nextMilestone && (
          <div className="space-y-2 bg-white p-4 border border-light-grey-2 rounded-2xl">
            <div className="flex justify-between items-center gap-2">
              <p
                className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
              >
                Next badge: {nextMilestone.name}
              </p>
              <span
                className={`text-[11px] text-complimentary-colour tabular-nums ${Magnetik_Medium.className}`}
              >
                {Math.min(
                  storiesReadCount,
                  nextMilestone.milestone,
                ).toLocaleString()}{" "}
                / {nextMilestone.milestone.toLocaleString()} stories
              </span>
            </div>
            <div className="bg-light-grey-2 rounded-full w-full h-2 overflow-hidden">
              <div
                className="bg-complimentary-colour rounded-full h-full transition-all duration-300"
                style={{ width: `${nextProgressPct}%` }}
              />
            </div>
            <p
              className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}
            >
              {nextMilestone.milestone > storiesReadCount
                ? `Read ${(nextMilestone.milestone - storiesReadCount).toLocaleString()} more ${
                    nextMilestone.milestone - storiesReadCount === 1
                      ? "story"
                      : "stories"
                  } to unlock.`
                : "Milestone reached! Complete a verified read to claim."}
            </p>
          </div>
        )}

        {earnedBadges.length > 0 ? (
          <div>
            <h3
              className={`text-xs uppercase tracking-wider text-primary-shade-4 mb-3 ${Magnetik_Medium.className}`}
            >
              Earned
            </h3>
            <div className="gap-3 grid grid-cols-2">
              {earnedBadges.map((badge: any) => (
                <BadgeCard
                  key={badge.id}
                  badge={badge}
                  onClick={() => setSelectedBadge(badge)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white/60 p-6 border border-light-grey-2 border-dashed rounded-2xl text-center">
            <p
              className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
            >
              No badges earned yet
            </p>
            <p
              className={`text-xs text-primary-shade-4 mt-1 ${Magnetik_Regular.className}`}
            >
              Complete your first story to unlock the Beginner badge.
            </p>
          </div>
        )}

        {upcomingBadges.length > 0 && (
          <div>
            <h3
              className={`text-xs uppercase tracking-wider text-primary-shade-4 mb-3 flex items-center gap-1.5 ${Magnetik_Medium.className}`}
            >
              Next Milestones <Lock size={12} />
            </h3>
            <div className="gap-3 grid grid-cols-2">
              {upcomingBadges.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} isLocked />
              ))}
            </div>
          </div>
        )}
      </ModalBody>
    </>
  );
};
