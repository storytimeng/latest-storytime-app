"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useTTSStore } from "@/src/stores/useTTSStore";
import { previewHref } from "@/src/lib/guestPreview";
import { useStory } from "@/src/hooks/useStoryDetail";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import { rewriteForCapacitor } from "@/lib/linkRewrite";
import { IS_ANDROID } from "@/lib/platform";

function visitor() {
  const value = document.cookie.match(/(?:^|; )st_reader=([a-f0-9-]+)/)?.[1];
  if (value) return value;
  if (!crypto.randomUUID) return;
  const id = crypto.randomUUID();
  document.cookie =
    "st_reader=" +
    id +
    "; Max-Age=604800; Path=/; SameSite=Lax" +
    (location.protocol === "https:" ? "; Secure" : "");
  return document.cookie.includes("st_reader=" + id) ? id : undefined;
}
export async function insights<T>(path: string, body?: object): Promise<T> {
  const token = useAuthStore.getState().token;
  const response = await fetch(getApiBaseUrl() + "/insights/" + path, {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body
      ? {
          method: "POST",
          body: JSON.stringify({ ...body, visitor: visitor() }),
          keepalive: true,
        }
      : {}),
  });
  if (!response.ok) throw Error("Unable to load story insights");
  const json = await response.json();
  return json.data ?? json;
}
function event<T = unknown>(story: string, kind: string, extra: object = {}) {
  if (!crypto.randomUUID) return Promise.resolve(undefined);
  return insights<T>(story + "/events", {
    id: crypto.randomUUID(),
    kind,
    ...extra,
  }).catch(() => undefined);
}
type Settings = {
  settings: { guestEnabled: boolean; visiblePercent: number; dwellMs: number };
};
function usePolicy() {
  return useSWR("insights/policy", () => insights<Settings>("policy"), {
    dedupingInterval: 60000,
  }).data?.settings;
}
const placements = new Set<string>();
let page = "";
export function useImpression(story: string) {
  const ref = useRef<HTMLAnchorElement>(null);
  const path = usePathname(),
    policy = usePolicy();
  useEffect(() => {
    const node = ref.current;
    if (!node || !policy || !window.IntersectionObserver) return;
    if (page !== path) {
      placements.clear();
      page = path;
    }
    const placement = path.split("/")[1] || "home",
      key = placement + ":" + story;
    if (placements.has(key)) return;
    let timer = 0,
      visible = false;
    const check = () => {
      window.clearTimeout(timer);
      if (visible && !document.hidden)
        timer = window.setTimeout(() => {
          if (!placements.has(key)) {
            placements.add(key);
            void event(story, "impression", { placement });
          }
          observer.disconnect();
        }, policy.dwellMs);
    };
    const threshold = policy.visiblePercent / 100;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= threshold;
        check();
      },
      { threshold },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", check);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [story, path, policy]);
  return ref;
}

type Sample = {
  content?: string;
  part?: string;
  episodes?: boolean;
  offset: number;
  reset?: string;
  reason?: string;
};
export function Discovery({
  story,
  available,
}: {
  story: string;
  available: boolean;
}) {
  const policy = usePolicy(),
    signedIn = useAuthStore((s) => !!s.token),
    router = useRouter();
  useEffect(() => {
    const record = () => {
      if (!document.hidden) void event(story, "detail");
    };
    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [story]);
  if (signedIn || !policy?.guestEnabled || !available) return null;
  return (
    <button
      type="button"
      onClick={() => router.push(previewHref(story))}
      className="mb-5 w-full rounded-full border border-current/25 py-3 text-sm font-semibold"
    >
      Read a free sample
    </button>
  );
}

export function GuestReader({ story }: { story: string }) {
  const router = useRouter();
  const open = useAuthModalStore((s) => s.openModal);
  const signedIn = useAuthStore((s) => !!s.token);
  const { story: details } = useStory(story);
  const [attempt, retry] = useState(0);
  const [sample, setSample] = useState<Sample>();
  const end = useRef<HTMLDivElement>(null);
  const storyPath = IS_ANDROID
    ? rewriteForCapacitor("/story/" + story)
    : "/story/" + story;
  useEffect(() => {
    let cancelled = false;
    if (signedIn) return;
    async function load() {
      try {
        const data = visitor()
          ? await insights<Sample>(story + "/sample", {})
          : { reason: "login", offset: 0 };
        if (!cancelled) setSample(data);
      } catch {
        if (!cancelled) setSample({ reason: "error", offset: 0 });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [story, attempt, signedIn]);
  useEffect(() => {
    const node = end.current;
    if (!sample?.content || !node || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        void event(story, "previewEnd", { part: sample.part });
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [sample, story]);
  function login() {
    const params = new URLSearchParams();
    if (sample?.part)
      params.set(sample.episodes ? "episodeId" : "chapterId", sample.part);
    if (sample?.offset) params.set("previewWords", String(sample.offset));
    params.set("fromPreview", "1");
    const href = "/story/" + story + "/read?" + params;
    const destination = IS_ANDROID ? rewriteForCapacitor(href) : href;
    if (signedIn) {
      router.replace(destination);
      return;
    }
    void event(story, "loginPrompt", { part: sample?.part });
    open("choice", destination);
  }
  return (
    <main className="min-h-dvh bg-accent-shade-1 text-primary">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-current/10 bg-accent-shade-1 px-5 pb-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <button
          type="button"
          onClick={() => router.replace(storyPath)}
          className="text-sm font-semibold"
        >
          &larr; Story details
        </button>
        <span className="text-xs font-bold uppercase tracking-widest">
          Free preview
        </span>
      </header>
      <article className="mx-auto max-w-2xl px-6 py-9 sm:px-10">
        <h1 className="mb-7 text-2xl font-bold leading-tight">
          {details?.title}
        </h1>
        {!sample && !signedIn && <p role="status">Opening preview...</p>}
        {sample?.content && (
          <div
            className="whitespace-pre-line pb-8 text-lg leading-9"
            style={{
              maskImage:
                "linear-gradient(black calc(100% - 3rem), transparent)",
            }}
          >
            {decode(sample.content)}
          </div>
        )}
        {(sample || signedIn) && (
          <div
            ref={end}
            className="space-y-3 rounded-2xl border border-current/15 p-6 text-center"
            aria-live="polite"
          >
            <h2 className="text-lg font-bold">
              {signedIn
                ? "Ready to read?"
                : sample?.reset
                  ? "Preview limit reached"
                  : sample?.content
                    ? "Enjoying this story?"
                    : sample?.reason === "error"
                      ? "Preview unavailable"
                      : sample?.reason === "login"
                        ? "Sign in to read"
                        : "Sign in to read this short story"}
            </h2>
            {sample?.reset && !signedIn && (
              <p className="text-sm">
                More samples available {new Date(sample.reset).toLocaleString()}
                .
              </p>
            )}
            {!signedIn && (
              <p className="text-sm opacity-80">
                Sign in or create a free account to keep reading and save your
                place.
              </p>
            )}
            {sample?.reason === "error" && !signedIn && (
              <button
                type="button"
                className="block mx-auto underline text-sm"
                onClick={() => {
                  setSample(undefined);
                  retry((n) => n + 1);
                }}
              >
                Retry preview
              </button>
            )}
            <button
              className="rounded-full bg-complimentary-colour px-6 py-3 font-bold text-white"
              type="button"
              onClick={login}
            >
              Continue reading
            </button>
          </div>
        )}
      </article>
    </main>
  );
}
function decode(text: string) {
  const node = document.createElement("textarea");
  node.innerHTML = text.replace(/<[^>]+>/g, "");
  return node.value;
}

type Session = {
  session: string;
  limited: boolean;
  progress: number;
  seconds: number;
};
export function useReadSession(
  story: string,
  part: string | undefined,
  content: string | undefined,
  ref: RefObject<HTMLDivElement | null>,
  audio: boolean,
) {
  useEffect(() => {
    if (!content || !navigator.onLine) return;
    const params = new URLSearchParams(location.search);
    const offset = Number(params.get("previewWords"));
    if (params.has("fromPreview")) void event(story, "return", { part });
    let disposed = false,
      start: Session | undefined,
      lastActive = Date.now(),
      elapsed = 0,
      progress = 0,
      lastSent = 0,
      finished = false;
    void event<Session>(story, "start", { part }).then((s) => {
      if (!disposed && s?.session) start = s;
    });
    function active() {
      lastActive = Date.now();
    }
    const signals = ["scroll", "pointerdown", "keydown", "touchstart"];
    signals.forEach((name) => window.addEventListener(name, active, true));
    const resume = window.setTimeout(() => {
      if (!ref.current || offset <= 0 || !Number.isFinite(offset)) return;
      const walker = document.createTreeWalker(
        ref.current,
        NodeFilter.SHOW_TEXT,
      );
      let remaining = offset;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const matches = Array.from((node.textContent || "").matchAll(/\S+/g));
        if (matches.length >= remaining) {
          const range = document.createRange();
          range.setStart(node, matches[remaining - 1]?.index || 0);
          range.collapse(true);
          const distance =
            range.getBoundingClientRect().top - innerHeight * 0.35;
          let container = ref.current.parentElement;
          while (container && container.scrollHeight <= container.clientHeight)
            container = container.parentElement;
          if (container && container.scrollHeight > container.clientHeight)
            container.scrollBy({ top: distance });
          else window.scrollBy({ top: distance });
          break;
        }
        remaining -= matches.length;
      }
    }, 550);
    function flush() {
      if (!start || !elapsed || lastSent === elapsed) return;
      lastSent = elapsed;
      void event<{ accepted: boolean }>(story, "progress", {
        session: start.session,
        seconds: elapsed,
        progress,
        part,
      }).then((result) => {
        if (!result?.accepted) lastSent = 0;
      });
    }
    const tick = window.setInterval(() => {
      if (
        !start ||
        !ref.current ||
        document.querySelector('[role="dialog"][aria-modal="true"]')
      )
        return;
      const rect = ref.current.getBoundingClientRect();
      if (audio) {
        const state = useTTSStore.getState();
        if (
          !state.isPlaying ||
          state.isPaused ||
          !state.estimatedDurationSeconds
        )
          return;
        progress = Math.min(
          100,
          Math.round(
            (100 * state.elapsedSeconds) / state.estimatedDurationSeconds,
          ),
        );
      } else {
        if (
          document.hidden ||
          Date.now() - lastActive > 60000 ||
          !rect.height ||
          rect.top >= innerHeight ||
          rect.bottom <= 0
        )
          return;
        progress = Math.max(
          progress,
          Math.min(
            100,
            Math.floor((100 * (innerHeight - rect.top)) / rect.height),
          ),
        );
      }
      elapsed++;
      if (
        progress >= start.progress &&
        elapsed >= start.seconds &&
        (!lastSent || elapsed - lastSent >= 30 || (!finished && progress >= 99))
      ) {
        finished = progress >= 99;
        flush();
      }
    }, 1000);
    window.addEventListener("pagehide", flush);
    return () => {
      disposed = true;
      flush();
      window.clearInterval(tick);
      window.clearTimeout(resume);
      window.removeEventListener("pagehide", flush);
      signals.forEach((name) => window.removeEventListener(name, active, true));
    };
  }, [story, part, content, ref, audio]);
}
export function Paywall({
  story,
  onClick,
}: {
  story: string;
  onClick: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        void event(story, "paywall");
        observer.disconnect();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [story]);
  return (
    <div
      ref={ref}
      className="mx-5 mb-8 rounded-2xl border border-current/15 bg-current/5 p-6 text-center space-y-3"
    >
      <h3 className="font-bold text-lg">Enjoying this story?</h3>
      <p className="text-sm opacity-85">
        You&apos;ve reached the end of your free preview. Unlock the rest with
        Storytime Premium.
      </p>
      <button
        type="button"
        onClick={() => {
          sessionStorage.setItem(
            "premiumReader",
            JSON.stringify({
              path: location.pathname + location.search,
              story,
              time: Date.now(),
            }),
          );
          onClick();
        }}
        className="rounded-full bg-complimentary-colour px-6 py-3 font-semibold text-white text-sm"
      >
        Unlock full story
      </button>
    </div>
  );
}
