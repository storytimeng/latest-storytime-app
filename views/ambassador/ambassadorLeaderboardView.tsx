"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LeaderboardEmptyState,
  LeaderboardEntryCard,
  LeaderboardFilterCard,
  LeaderboardHeader,
  LeaderboardResetCard,
  LeaderboardSkeletonList,
} from "@/components/ambassador/AmbassadorLeaderboardComponents";
import {
  fetchAmbassadorDashboard,
  fetchAmbassadorLeaderboard,
} from "@/src/lib/ambassadors";
import {
  getDefaultLeaderboardScope,
  LEADERBOARD_PAGE_SIZE,
  type AmbassadorLeaderboardEntry,
  type LeaderboardScope,
} from "@/src/lib/leaderboard";
import { useRequireAmbassador } from "@/src/hooks/useRequireAmbassador";
import { RankWindow } from "@/components/reusables/RankWindow";
import { useRef } from "react";
import { Loader2 } from "lucide-react";
import { showToast } from "@/lib/showNotification";

export default function AmbassadorLeaderboardView() {
  const { isLoading: guardLoading, isAmbassador } = useRequireAmbassador();
  const requestId = useRef(0);
  const [ownRank, setOwnRank] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [scope, setScope] = useState<LeaderboardScope>("campus");
  const [entries, setEntries] = useState<AmbassadorLeaderboardEntry[]>([]);
  const [nextResetDate, setNextResetDate] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [scopeReady, setScopeReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchAmbassadorDashboard()
      .then((dashboard) => {
        if (cancelled) return;
        setScope(getDefaultLeaderboardScope(dashboard.ambassador.type));
        setScopeReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setScopeReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadLeaderboard = useCallback(
    async (nextScope: LeaderboardScope, offset = 0, append = false) => {
      const request = ++requestId.current;
      setFailed(false);
      if (offset === 0) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const data = await fetchAmbassadorLeaderboard({
          scope: nextScope,
          limit: LEADERBOARD_PAGE_SIZE,
          offset,
        });

        if (request !== requestId.current) return;
        setOwnRank(data.ownRank);
        setEntries((current) =>
          append ? [...current, ...data.leaderboard] : data.leaderboard,
        );
        setNextResetDate(data.nextResetDate);
        setHasMore(data.hasMore);
      } catch {
        if (request !== requestId.current) return;
        setFailed(true);
        if (!append) {
          setEntries([]);
          setHasMore(false);
        }
        showToast({ type: "error", message: "Failed to load leaderboard" });
      } finally {
        if (request === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!scopeReady) return;
    void loadLeaderboard(scope, 0, false);
  }, [scope, scopeReady, loadLeaderboard]);

  const handleScopeChange = (nextScope: LeaderboardScope) => {
    if (nextScope === scope) return;
    setScope(nextScope);
  };

  const handleLoadMore = () => {
    if (!hasMore || loadingMore) return;
    void loadLeaderboard(scope, entries.length, true);
  };

  const showEmptyState = !loading && entries.length === 0;

  if (guardLoading || !isAmbassador) {
    return (
      <div className="min-h-screen bg-accent-shade-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-colour" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-accent-shade-1 max-w-md mx-auto pb-10">
      <LeaderboardHeader />

      <div className="space-y-4">
        <LeaderboardFilterCard
          scope={scope}
          onScopeChange={handleScopeChange}
        />

        {loading ? (
          <LeaderboardSkeletonList />
        ) : showEmptyState ? (
          <LeaderboardEmptyState />
        ) : (
          <div className="mx-4">
            <RankWindow
              key={scope}
              label="Ambassador rankings"
              rows={entries}
              ownRank={ownRank}
              more={hasMore}
              loading={loadingMore}
              error={failed}
              onMore={handleLoadMore}
              render={(entry, mine) => (
                <LeaderboardEntryCard entry={entry} isCurrentUser={mine} />
              )}
              unloaded={
                <div className="p-4 font-semibold text-sm text-primary-colour">
                  #{ownRank} &middot; You
                </div>
              }
            />
          </div>
        )}
        {showEmptyState && failed && (
          <button
            className="mx-4 underline"
            onClick={() => loadLeaderboard(scope)}
          >
            Retry rankings
          </button>
        )}

        {nextResetDate && (
          <LeaderboardResetCard nextResetDate={nextResetDate} />
        )}
      </div>
    </div>
  );
}
