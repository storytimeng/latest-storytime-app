"use client";
import { useEffect, useRef, type ReactNode } from "react";

export function RankWindow<T extends { rank: number }>({
  rows,
  ownRank,
  render,
  unloaded,
  more,
  loading,
  onMore,
  label,
  error = false,
}: {
  rows: T[];
  ownRank?: number | null;
  render: (row: T, mine: boolean) => ReactNode;
  unloaded?: ReactNode;
  more: boolean;
  loading: boolean;
  onMore: () => void;
  label: string;
  error?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!more || loading || error || !marker.current || !list.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          onMore();
        }
      },
      { root: list.current, rootMargin: "0px 0px 120px 0px" },
    );
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [more, loading, onMore, error, rows.length]);
  const pinned = "sticky top-0 bottom-0 z-10 bg-orange-50 shadow-sm";
  return (
    <div
      ref={list}
      role="region"
      tabIndex={0}
      aria-label={label}
      className="max-h-[min(60dvh,26rem)] overflow-y-auto rounded-2xl border border-light-grey-2 bg-white [overflow-anchor:none]"
    >
      {rows.map((row) => (
        <div
          key={row.rank}
          className={row.rank === ownRank ? pinned : "border-b border-black/5"}
          aria-current={row.rank === ownRank ? "true" : undefined}
        >
          {render(row, row.rank === ownRank)}
        </div>
      ))}
      {more && (
        <button
          type="button"
          ref={marker}
          disabled={loading}
          onClick={onMore}
          className="w-full p-3 text-sm text-primary-colour"
        >
          {loading ? "Loading..." : error ? "Try again" : "Load more rankings"}
        </button>
      )}
      {!!ownRank && !rows.some((r) => r.rank === ownRank) && (
        <div aria-current="true" className={pinned}>
          {unloaded}
        </div>
      )}
    </div>
  );
}
