"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { isNativeAndroid } from "@/lib/platform";
import useSWR from "swr";
import { client } from "@/src/client/client.gen";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";

type Placement = "home" | "notifications" | "reader";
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
type Ads = Partial<
  Record<
    Placement,
    {
      provider?: string;
      publisherId?: string;
      slotId?: string;
      enabled: boolean;
      imageUrl?: string;
      title: string;
      description: string;
      url: string;
    }
  >
>;

export function SponsoredCard({ placement }: { placement: Placement }) {
  const { canShowAds } = usePremiumFeatures();
  const { data } = useSWR(
    canShowAds ? "sponsored-placements" : null,
    async () => {
      const { data } = await client.get({ url: "/app-config/ads" });
      const result = data as Ads & { data?: Ads };
      return result?.data ?? result;
    },
    { shouldRetryOnError: false, refreshInterval: 300000 },
  );
  const ad = data?.[placement];
  if (!canShowAds || !ad?.enabled) return null;
  if (ad.provider === "google") {
    const { publisherId, slotId } = ad;
    if (
      isNativeAndroid() ||
      placement === "notifications" ||
      !publisherId ||
      !slotId ||
      !/^ca-pub-\d{16}$/.test(publisherId) ||
      !/^\d{10}$/.test(slotId)
    )
      return null;
    return (
      <GoogleUnit
        key={publisherId + slotId}
        publisher={publisherId}
        slot={slotId}
      />
    );
  }
  if (!ad.url?.startsWith("https://")) return null;
  return (
    <aside
      aria-label="Advertisement"
      className="my-4 rounded-2xl border border-current/20 bg-current/5"
    >
      <a
        className="block p-4 break-words"
        href={ad.url}
        target="_blank"
        rel="sponsored noopener noreferrer"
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
