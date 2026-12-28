"use client";

import { observeAd } from "./adClock";
import Image from "next/image";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { useEffect, useRef, useState } from "react";
import { isNativeAndroid } from "@/lib/platform";
import useSWR from "swr";
import { client } from "@/src/client/client.gen";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";

type Placement = "home" | "notifications" | "reader" | "library" | "story";
function GoogleUnit({ publisher, slot }: { publisher: string; slot: string }) {
  const unit = useRef<HTMLModElement>(null);
  useEffect(() => {
    const el = unit.current;
    if (!el || el.dataset.requested) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !el.offsetWidth || el.dataset.requested)
        return;
      observer.disconnect();
      el.dataset.requested = "true";
      if (!document.getElementById("storytime-adsense")) {
        const script = document.createElement("script");
        script.id = "storytime-adsense";
        script.async = true;
        script.crossOrigin = "anonymous";
        script.src =
          "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
          publisher;
        script.onerror = () => {
          el.hidden = true;
          script.remove();
        };
        document.head.appendChild(script);
      }
      const w = window as Window & { adsbygoogle?: object[] };
      try {
        (w.adsbygoogle ??= []).push({});
      } catch {
        el.hidden = true;
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [publisher, slot]);
  return (
    <aside aria-label="Advertisement" className="my-6 overflow-hidden">
      <ins
        ref={unit}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={publisher}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
type Creative = {
  title: string;
  description: string;
  imageUrl: string;
  url: string;
  seconds: number;
  every: number;
  dailyCap: number;
};
type Campaign = {
  id: string;
  creative: Creative;
  placements: Placement[];
  endsAt: string;
};
type Feed = {
  campaigns: Campaign[];
  google: Partial<Record<Placement, { publisherId: string; slotId: string }>>;
};
type Display = { id: string; campaignId: string };
type History = { day: string; views: number; visits: number };
const fallback = new Map<string, History>();

function historyFor(id: string): History {
  let entry = fallback.get(id);
  try {
    entry = JSON.parse(localStorage.getItem("st-ad:" + id) ?? "null") ?? entry;
  } catch {}
  const day = new Date().toISOString().slice(0, 10);
  return {
    day,
    views: entry?.day === day ? entry.views : 0,
    visits: entry?.visits ?? 0,
  };
}
function remember(id: string, history: History) {
  fallback.set(id, history);
  try {
    localStorage.setItem("st-ad:" + id, JSON.stringify(history));
  } catch {}
}

function record(
  display: Display,
  placement: Placement,
  event: "view" | "click",
) {
  void fetch(getApiBaseUrl() + "/ads/events", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      campaignId: display.campaignId,
      displayId: display.id,
      placement,
      event,
    }),
  }).catch(() => {});
}

function Rotation({ feed, placement }: { feed: Feed; placement: Placement }) {
  const [display, setDisplay] = useState<Display | null>();
  const visits = useRef(new Map<string, number>());
  const element = useRef<HTMLElement>(null);
  const [finished, setFinished] = useState(false);
  const wasCustom = useRef(false);
  const counted = useRef("");
  const current = feed.campaigns.find((c) => c.id === display?.campaignId);
  const google = feed.google[placement];

  useEffect(() => {
    if (finished || (display === null && google)) return;
    const candidates = feed.campaigns.filter((c) => {
      if (
        !c.placements.includes(placement) ||
        Date.parse(c.endsAt) <= Date.now()
      )
        return false;
      const h = historyFor(c.id);
      if (!visits.current.has(c.id)) {
        visits.current.set(c.id, h.visits++);
        remember(c.id, h);
      }
      return (
        visits.current.get(c.id)! % c.creative.every === 0 &&
        h.views < c.creative.dailyCap
      );
    });
    if (
      current &&
      current.placements.includes(placement) &&
      Date.parse(current.endsAt) > Date.now()
    )
      return;
    const selected = candidates.sort(
      (a, b) => historyFor(a.id).views - historyFor(b.id).views,
    )[0];
    if (selected) {
      wasCustom.current = true;
      setDisplay({ id: crypto.randomUUID(), campaignId: selected.id });
    } else if (wasCustom.current) setFinished(true);
    else setDisplay(null);
  }, [current, feed, placement, finished, display, google]);

  useEffect(() => {
    const el = element.current;
    if (!el || !current || !display || finished) return;
    const next = () => {
      const candidates = feed.campaigns.filter((c) =>
        c.placements.includes(placement),
      );
      const index = candidates.indexOf(current);
      const choice = [
        ...candidates.slice(index + 1),
        ...candidates.slice(0, index),
      ].find((c) => {
        const h = historyFor(c.id);
        return (
          Date.parse(c.endsAt) > Date.now() &&
          h.views < c.creative.dailyCap &&
          (visits.current.get(c.id) ?? 0) % c.creative.every === 0
        );
      });
      if (choice)
        setDisplay({ id: crypto.randomUUID(), campaignId: choice.id });
      else setFinished(true);
    };
    return observeAd(
      el,
      current.creative.seconds,
      Date.parse(current.endsAt),
      () => {
        if (counted.current === display.id) return;
        const h = historyFor(current.id);
        if (h.views >= current.creative.dailyCap) {
          next();
          return;
        }
        counted.current = display.id;
        remember(current.id, { ...h, views: h.views + 1 });
        record(display, placement, "view");
      },
      next,
    );
  }, [display, current, feed, placement, finished]);

  if (finished) return null;
  if (
    display === null &&
    google &&
    !isNativeAndroid() &&
    /^ca-pub-\d{16}$/.test(google.publisherId) &&
    /^\d{10}$/.test(google.slotId)
  ) {
    return (
      <GoogleUnit
        key={google.publisherId + google.slotId}
        publisher={google.publisherId}
        slot={google.slotId}
      />
    );
  }
  if (!display || !current) return null;
  const ad = current.creative;
  if (!ad.url.startsWith("https://")) return null;
  return (
    <aside
      ref={element}
      key={display.id}
      aria-label="Advertisement"
      className="my-4 rounded-2xl border border-current/20 bg-current/5"
    >
      <a
        href={ad.url}
        onClick={() => record(display, placement, "click")}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="block p-4 break-words"
      >
        <span className="block text-xs uppercase tracking-widest opacity-80">
          Sponsored
        </span>
        {ad.imageUrl?.startsWith("https://res.cloudinary.com/") && (
          <Image
            src={ad.imageUrl}
            unoptimized
            alt=""
            width={800}
            height={300}
            className="mt-2 rounded-lg w-full max-h-56 object-contain"
          />
        )}
        <strong className="block mt-1">
          {ad.title} <span aria-hidden>↗</span>
        </strong>
        {ad.description && (
          <span className="block text-sm">{ad.description}</span>
        )}
      </a>
    </aside>
  );
}
export function SponsoredCard({ placement }: { placement: Placement }) {
  const { canShowAds } = usePremiumFeatures();
  const { data } = useSWR(
    canShowAds ? "campaign-feed" : null,
    async () => {
      const result = await client.get({ url: "/ads/feed" });
      if (result.error) throw Error("Ad feed unavailable");
      const payload = result.data as Feed & { data?: Feed };
      return payload.data ?? payload;
    },
    { refreshInterval: 60000, shouldRetryOnError: false },
  );
  return canShowAds && data?.campaigns ? (
    <Rotation feed={data} placement={placement} />
  ) : null;
}
