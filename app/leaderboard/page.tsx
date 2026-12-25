"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Trophy,
  BookOpen,
  PenTool,
  Clock,
  Users,
  ChevronRight,
  Info,
} from "lucide-react";
import { Link } from "@/components/AppLink";
import { Avatar } from "@heroui/avatar";
import { Switch } from "@heroui/switch";
import { Skeleton } from "@heroui/skeleton";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useApiUserStats } from "@/src/hooks/useApiUserStats";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { showToast } from "@/lib/showNotification";

type BoardTab = "readers" | "authors" | "time";
type BoardPeriod = "week" | "month" | "all";

export default function LeaderboardPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { stats } = useApiUserStats();

  const [activeTab, setActiveTab] = useState<BoardTab>("readers");
  const [period, setPeriod] = useState<BoardPeriod>("month");
  const [isLoading, setIsLoading] = useState(true);
  const [boards, setBoards] = useState<Record<BoardTab, any[]>>({
    readers: [],
    authors: [],
    time: [],
  });
  const [publicOptIn, setPublicOptIn] = useState<boolean>(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) return;
    let mounted = true;
    (async () => {
      try {
        const token = await ensureValidToken();
        if (!token) return;
        const res = await fetch(`${getApiBaseUrl()}/users/preferences`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = await res.json();
        const data = json?.data ?? json;
        if (mounted && typeof data?.publicLeaderboardOptIn === "boolean") {
          setPublicOptIn(data.publicLeaderboardOptIn);
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setPrefsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    (async () => {
      try {
        const base = getApiBaseUrl();
        const [readersRes, authorsRes, timeRes] = await Promise.all([
          fetch(`${base}/users/leaderboard/readers?limit=15&period=${period}`),
          fetch(`${base}/users/leaderboard/authors?limit=15&period=${period}`),
          fetch(
            `${base}/users/leaderboard/reading-time?limit=15&period=${period}`,
          ),
        ]);

        const parseBoard = async (res: Response) => {
          if (!res.ok) return [];
          const json = await res.json();
          const list = json?.data?.leaderboard ?? json?.leaderboard ?? [];
          return Array.isArray(list) ? list : [];
        };

        const [readers, authors, time] = await Promise.all([
          parseBoard(readersRes),
          parseBoard(authorsRes),
          parseBoard(timeRes),
        ]);

        if (mounted) {
          setBoards({
            readers,
            authors,
            time: time.filter(
              (item: any) =>
                Number(
                  item?.totalReadingTime ?? item?.totalReadingTimeSeconds ?? 0,
                ) >= 60,
            ),
          });
        }
      } catch (err) {
        console.error("Failed to fetch leaderboard:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [period, publicOptIn]);

  const handleToggleOptIn = async (nextValue: boolean) => {
    const previous = publicOptIn;
    setPublicOptIn(nextValue);
    try {
      const token = await ensureValidToken();
      if (!token) throw new Error("Please log in first");
      const res = await fetch(`${getApiBaseUrl()}/users/preferences`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ publicLeaderboardOptIn: nextValue }),
      });
      if (!res.ok) throw new Error("Could not update preference");
      showToast({
        type: "success",
        message: nextValue
          ? "You are now visible on public leaderboards"
          : "Hidden from public leaderboards",
      });
    } catch (error: any) {
      setPublicOptIn(previous);
      showToast({
        type: "error",
        message: error?.message || "Could not update ranking visibility",
      });
    }
  };

  const rows = boards[activeTab] || [];

  const tabs: Array<{
    id: BoardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "readers", label: "Top Readers", icon: BookOpen },
    { id: "authors", label: "Top Authors", icon: PenTool },
    { id: "time", label: "Reading Time", icon: Clock },
  ];

  const periods: Array<{ id: BoardPeriod; label: string }> = [
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
    { id: "all", label: "All Time" },
  ];

  return (
    <div className="min-h-screen bg-accent-shade-1 pb-24">
      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/home"
              aria-label="Back to home"
              className="p-2 rounded-full hover:bg-black/5 text-primary-colour"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-complimentary-colour">
                Discover · Community
              </p>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-complimentary-colour" />
                <h1
                  className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
                >
                  Community &amp; Leaderboard
                </h1>
              </div>
            </div>
          </div>
        </div>

        {/* Ambassador Community Card */}
        <Link
          href="/ambassador"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#F3D9B5] bg-gradient-to-r from-[#FFF4E6] to-[#FFE7C7] p-4 hover:border-complimentary-colour transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-complimentary-colour text-white flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className={`text-sm text-[#361B17] ${Magnetik_Bold.className}`}>
                Storytime Ambassador Programme
              </p>
              <p
                className={`text-xs text-[#5A3528] truncate ${Magnetik_Regular.className}`}
              >
                Lead reading clubs, invite readers, and represent Storytime
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#361B17] shrink-0" />
        </Link>

        {/* Your Progress & Public Ranking Opt-In (signed-in users) */}
        {isAuthenticated() && (
          <div className="rounded-2xl border border-light-grey-2 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p
                  className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
                >
                  Appear on Public Leaderboards
                </p>
                <p
                  className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}
                >
                  Opt in to share your rank publicly, or turn off to track privately
                </p>
              </div>
              <Switch
                size="sm"
                color="warning"
                aria-label="Appear on public leaderboards"
                isDisabled={!prefsLoaded}
                isSelected={publicOptIn}
                onValueChange={handleToggleOptIn}
              />
            </div>

            {stats && (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-grey-2 text-center">
                <div className="rounded-xl bg-[#FFF9F2] p-2">
                  <p
                    className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
                  >
                    {Number(stats.storiesRead || 0).toLocaleString()}
                  </p>
                  <p
                    className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
                  >
                    Your Reads
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF9F2] p-2">
                  <p
                    className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
                  >
                    {Number(stats.storiesWritten || 0).toLocaleString()}
                  </p>
                  <p
                    className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
                  >
                    Published
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF9F2] p-2">
                  <p
                    className={`text-sm text-primary-colour ${Magnetik_Bold.className}`}
                  >
                    {Number((stats as any).badgesCount ?? 0).toLocaleString()}
                  </p>
                  <p
                    className={`text-[10px] text-primary-shade-4 ${Magnetik_Regular.className}`}
                  >
                    Badges
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Period Selector */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            role="group"
            aria-label="Ranking period"
            className="inline-flex rounded-full border border-light-grey-2 bg-white p-1"
          >
            {periods.map((p) => {
              const selected = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${Magnetik_Medium.className} ${
                    selected
                      ? "bg-primary-colour text-white"
                      : "text-primary-shade-4 hover:text-primary-colour"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-light-grey-2 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 px-3 pb-3 text-sm whitespace-nowrap transition-colors ${
                  active
                    ? `text-complimentary-colour ${Magnetik_Bold.className}`
                    : `text-primary-shade-3 hover:text-primary-colour ${Magnetik_Regular.className}`
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-complimentary-colour rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* List */}
        <div className="rounded-2xl border border-light-grey-2 bg-white divide-y divide-light-grey-2/70 overflow-hidden">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 p-4">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-36 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
              </div>
            ))
          ) : rows.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <p
                className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
              >
                No qualifying entries for this period yet
              </p>
              <p
                className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
              >
                Start reading or publishing to claim the top spot.
              </p>
            </div>
          ) : (
            rows.map((item: any, idx: number) => {
              const user = item.user || item;
              const name =
                user?.penName?.trim() ||
                `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
                "Storytime Reader";
              const avatar = user?.avatar || undefined;
              const totalSeconds = Number(
                item.totalReadingTime ?? item.totalReadingTimeSeconds ?? 0,
              );
              const metric =
                activeTab === "readers"
                  ? `${Number(item.storiesRead || 0).toLocaleString()} ${Number(item.storiesRead) === 1 ? "story" : "stories"} read`
                  : activeTab === "authors"
                    ? `${Number(item.storiesWritten || 0).toLocaleString()} ${Number(item.storiesWritten) === 1 ? "story" : "stories"} published`
                    : `${Math.max(1, Math.round(totalSeconds / 60)).toLocaleString()} mins read`;

              return (
                <div
                  key={user?.id || idx}
                  className="flex items-center gap-3 px-4 py-3.5"
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 ${Magnetik_Bold.className} ${
                      idx === 0
                        ? "bg-amber-100 text-amber-700"
                        : idx === 1
                          ? "bg-slate-100 text-slate-700"
                          : idx === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-black/5 text-primary-shade-4"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <Avatar src={avatar} name={name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm text-primary-colour truncate ${Magnetik_Medium.className}`}
                    >
                      {name}
                    </p>
                    <p
                      className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
                    >
                      {metric}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* How Rankings Work (Checklist A.8) */}
        <div className="rounded-2xl border border-light-grey-2 bg-white/80 p-4 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-complimentary-colour shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-primary-shade-4">
            <p className={`text-primary-colour ${Magnetik_Bold.className}`}>
              How rankings are calculated
            </p>
            <p className={Magnetik_Regular.className}>
              <strong>Top Readers</strong> counts distinct stories with verified reading engagement (30s+ active reading &amp; 25%+ progress, or full completion on short pieces).{" "}
              <strong>Top Authors</strong> counts published non-draft stories.{" "}
              <strong>Reading Time</strong> sums active foreground reading time (minimum 1 minute). Only members who opt into public rankings appear above.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
