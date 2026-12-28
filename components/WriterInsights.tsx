"use client";
import { useState } from "react";
import useSWR from "swr";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { insights } from "./ReaderInsights";
import { InsightsReport, type Report } from "./InsightsReport";
export function WriterInsights({
  stories,
}: {
  stories: { id: string; title: string }[];
}) {
  const [selected, setSelected] = useState(""),
    [period, setPeriod] = useState("30");
  const token = useAuthStore((s) => s.token);
  const id = stories.some((s) => s.id === selected) ? selected : "";
  const path = "mine/" + id + "?days=" + period;
  const { data, error, isLoading } = useSWR(
    id && token ? [path, token] : null,
    () => insights<Report>(path),
    { keepPreviousData: false },
  );
  if (!stories.length) return null;
  return (
    <section className="border border-current/15 rounded-2xl mb-5 p-4 space-y-4 text-primary">
      <h2 className="font-bold text-base">Story insights</h2>
      <div className="flex gap-2">
        <select
          aria-label="Published story"
          className="min-w-0 flex-1 bg-transparent border border-current/20 rounded-xl p-2 text-sm"
          value={id}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Choose a published story</option>
          {stories.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Period"
          className="bg-transparent border border-current/20 rounded-xl p-2 text-sm"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          {[7, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n} days
            </option>
          ))}
        </select>
      </div>
      {id &&
        (error ? (
          <p role="alert">Could not load insights.</p>
        ) : isLoading ? (
          <p>Loading activity...</p>
        ) : (
          data && <InsightsReport report={data} />
        ))}
    </section>
  );
}
