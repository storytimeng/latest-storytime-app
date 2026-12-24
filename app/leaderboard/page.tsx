"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Trophy, BookOpen, PenTool, Clock } from "lucide-react";
import { Link } from "@/components/AppLink";
import { Avatar } from "@heroui/avatar";
import { Skeleton } from "@heroui/skeleton";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import {
  usersControllerGetTopReaders,
  usersControllerGetTopAuthors,
  usersControllerGetTopReadersByTime,
} from "@/src/client/sdk.gen";

type BoardTab = "readers" | "authors" | "time";

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<BoardTab>("readers");
  const [isLoading, setIsLoading] = useState(true);
  const [boards, setBoards] = useState<Record<BoardTab, any[]>>({
    readers: [],
    authors: [],
    time: [],
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [readersRes, authorsRes, timeRes] = await Promise.all([
          usersControllerGetTopReaders(),
          usersControllerGetTopAuthors(),
          usersControllerGetTopReadersByTime(),
        ]);

        const extract = (res: any) => {
          if (res && !res.error) {
            const data = res.data as any;
            const list = data?.leaderboard || data?.data?.leaderboard || [];
            return Array.isArray(list) ? list : [];
          }
          return [];
        };

        if (mounted) {
          setBoards({
            readers: extract(readersRes),
            authors: extract(authorsRes),
            time: extract(timeRes).filter(
              (item: any) => Number(item?.totalReadingTime || 0) > 0,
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
  }, []);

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

  return (
    <div className="min-h-screen bg-accent-shade-1 pb-24">
      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-5">
        <div className="flex items-center gap-3">
          <Link
            href="/home"
            aria-label="Back to home"
            className="p-2 rounded-full hover:bg-black/5 text-primary-colour"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-complimentary-colour" />
            <h1 className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}>
              Community Leaderboard
            </h1>
          </div>
        </div>

        <p className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}>
          Rankings reflect verified reading and publishing activity on Storytime.
          Entries with zero recorded reading time are hidden from the Reading Time board.
        </p>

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
              <p className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}>
                No qualifying entries yet
              </p>
              <p className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Start reading or publishing to claim the top spot.
              </p>
            </div>
          ) : (
            rows.map((item: any, idx: number) => {
              const user = item.user || item;
              const name =
                user?.penName?.trim() ||
                `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
                "Reader";
              const avatar = user?.avatar || undefined;
              const metric =
                activeTab === "readers"
                  ? `${Number(item.storiesRead || 0).toLocaleString()} stories read`
                  : activeTab === "authors"
                    ? `${Number(item.storiesWritten || 0).toLocaleString()} stories written`
                    : `${Math.max(1, Math.round(Number(item.totalReadingTime || 0) / 60)).toLocaleString()} mins read`;

              return (
                <div key={user?.id || idx} className="flex items-center gap-3 px-4 py-3.5">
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
      </div>
    </div>
  );
}
