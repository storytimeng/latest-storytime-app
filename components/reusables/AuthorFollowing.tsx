"use client";
import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useCoverLookahead } from "@/src/hooks/useCoverLookahead";
import Image from "next/image";
import {
  BookOpen,
  UsersRound,
  ChevronRight,
  ChevronLeft,
  X,
} from "lucide-react";
import { Link } from "@/components/AppLink";
import { client } from "@/src/client/client.gen";
import { useUserStore } from "@/src/stores/useUserStore";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import { showToast } from "@/lib/showNotification";

type Writer = { name: string; storyId?: string; title?: string };
function useFollowing() {
  const id = useUserStore((s) => s.user?.id);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  return useSWR(signedIn && id ? ["following", id] : null, async () => {
    const res = await client.get({ url: "/users/following" });
    if (res.error) throw Error();
    const body = res.data as {
      authors: Writer[];
      data?: { authors: Writer[] };
    };
    return (body.data ?? body).authors;
  });
}

export function FollowButton({
  penName,
  compact,
}: {
  penName: string;
  compact?: boolean;
}) {
  const { mutate: refresh } = useSWRConfig();
  const myPenName = useUserStore((s) => s.user?.penName);
  const self = useUserStore((s) => s.user?.id);
  const { data, mutate, error } = useFollowing();
  const [busy, setBusy] = useState(false);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const open = useAuthModalStore((s) => s.openModal);
  const following = data?.some((writer) => writer.name === penName);
  if (!penName || penName === myPenName) return null;
  async function toggle() {
    if (!signedIn) return open("login");
    if (error) {
      await mutate();
      return;
    }
    setBusy(true);
    try {
      const url = "/users/following?penName=" + encodeURIComponent(penName);
      const result = following
        ? await client.delete({ url })
        : await client.put({ url });
      if (result.error) throw Error();
      await mutate();
      void refresh(
        (key) =>
          Array.isArray(key) && key[0] === "writer-books" && key[1] === self,
        undefined,
        { revalidate: true },
      );
      showToast({
        type: "success",
        message: following
          ? "Author unfollowed"
          : "Following author. Find them in Library.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Could not update followed authors. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      className={
        "shrink-0 rounded-full border border-current/30 px-4 py-2 text-sm font-medium " +
        (following ? "" : "bg-primary-colour text-accent-shade-1")
      }
      type="button"
      aria-pressed={!!following}
      disabled={busy || (signedIn && !data && !error)}
      onClick={toggle}
    >
      {busy
        ? "Saving..."
        : error
          ? "Retry following list"
          : following
            ? "Unfollow"
            : compact
              ? "Follow"
              : "Follow author"}
    </button>
  );
}

export function FollowedAuthors() {
  const { data } = useFollowing();
  return (
    <Link
      href="/library/following"
      className="mx-4 md:mx-6 lg:mx-8 mb-4 flex items-center gap-3 rounded-2xl bg-accent-shade-2 px-4 py-3 text-primary-colour"
    >
      <UsersRound size={20} />
      <span className="flex-1 font-semibold">Authors you follow</span>
      {!!data?.length && <span className="text-sm">{data.length}</span>}
      <ChevronRight size={18} />
    </Link>
  );
}

type Book = {
  id: string;
  title: string;
  imageUrl?: string;
  byline?: string;
  onlyOnStorytime: boolean;
  rating?: number;
  storyStatus: string;
};
function useBooks(path: string | null) {
  const id = useUserStore((s) => s.user?.id);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  return useSWR(
    signedIn && id && path ? ["writer-books", id, path] : null,
    async () => {
      const res = await client.get({ url: "/users/following/" + path });
      if (res.error) throw Error();
      type Payload = { books: Book[]; hasMore?: boolean };
      const body = res.data as Payload & { data?: Payload };
      return body.data ?? body;
    },
    { revalidateOnMount: true },
  );
}
function Cover({ book, eager }: { book: Book; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link
      href={"/story/" + book.id}
      className="group min-w-0 block text-primary-colour"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-accent-shade-2 flex items-center justify-center">
        {book.imageUrl && !failed ? (
          <Image
            loading={eager ? "eager" : "lazy"}
            fill
            sizes="160px"
            src={book.imageUrl}
            onError={() => setFailed(true)}
            alt=""
            className="object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <BookOpen size={32} />
        )}
        {book.onlyOnStorytime && (
          <span className="absolute top-2 left-2 text-xs bg-black/80 text-white rounded-full px-2 py-1">
            Premium
          </span>
        )}
      </div>
      <p className="font-semibold text-sm mt-2 line-clamp-2 break-words">
        {book.title}
      </p>
      <p className="text-xs mt-1 truncate opacity-75">
        {book.byline
          ? "From " + book.byline
          : book.rating?.toFixed(1) + " / 5 stars"}
      </p>
    </Link>
  );
}
export function Recommendations({ freeOnly }: { freeOnly: boolean }) {
  const { data } = useBooks("recommendations?free=" + freeOnly);
  const { ref, until } = useCoverLookahead(data?.books.length ?? 0);
  if (!data?.books.length) return null;
  return (
    <section className="py-2 text-primary-colour">
      <h2 className="text-xl font-bold">Recommended for you</h2>
      <p className="text-sm opacity-70 mt-1">
        Unread picks from writers you follow and highly rated stories
      </p>
      <div ref={ref} className="flex gap-4 overflow-x-auto snap-x py-4">
        {data.books.map((book, index) => (
          <div key={book.id} className="w-32 md:w-40 shrink-0 snap-start">
            <Cover book={book} eager={index < until} />
          </div>
        ))}
      </div>
    </section>
  );
}
export function FollowingPage() {
  const { data: authors, error, mutate } = useFollowing();
  const [tab, setTab] = useState("Stories");
  const [writer, setWriter] = useState("");
  const [page, setPage] = useState(1);
  const selected = authors?.find((a) => a.name === writer);
  const books = useBooks(
    tab === "Stories" && authors?.length
      ? "books?page=" +
          page +
          (selected ? "&writer=" + encodeURIComponent(selected.name) : "")
      : null,
  );
  const browse = (id: string) => {
    setWriter(id);
    setPage(1);
    setTab("Stories");
  };
  return (
    <main className="max-w-5xl mx-auto px-4 md:px-8 py-6 pb-32 text-primary-colour">
      <Link href="/library" className="inline-flex gap-1 items-center text-sm">
        <ChevronLeft size={16} /> Library
      </Link>
      <h1 className="text-2xl font-bold mt-5">Authors you follow</h1>
      <nav
        className="flex gap-6 my-5 border-b border-current/15"
        aria-label="Following"
      >
        {["Stories", "Authors"].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => (name === "Stories" ? browse("") : setTab(name))}
            className={
              "pb-3 font-semibold " +
              (tab === name ? "border-b-2" : "opacity-60")
            }
          >
            {name}
            {name === "Authors" && authors ? " (" + authors.length + ")" : ""}
          </button>
        ))}
      </nav>
      {error ? (
        <button onClick={() => mutate()}>Retry loading authors</button>
      ) : !authors ? (
        <p>Loading authors...</p>
      ) : !authors.length ? (
        <div className="py-16 text-center space-y-4">
          <UsersRound className="mx-auto" size={36} />
          <h2 className="font-semibold text-lg">Find a writer you love</h2>
          <p>Open Writers &amp; Cast on a story to follow its creators.</p>
          <Link href="/home" className="underline inline-block">
            Discover stories
          </Link>
        </div>
      ) : tab === "Authors" ? (
        <div className="grid md:grid-cols-2 gap-x-8">
          {authors.map((a) => (
            <div
              key={a.name}
              className="flex gap-3 items-center py-4 border-b border-current/10"
            >
              <button
                className="text-left flex items-center flex-1 gap-3 min-w-0"
                onClick={() => browse(a.name)}
              >
                <span className="rounded-full bg-accent-shade-2 size-11 shrink-0 grid place-items-center font-bold">
                  {a.name[0]?.toUpperCase()}
                </span>
                <span className="min-w-0">
                  <strong className="block truncate">{a.name}</strong>
                  <span className="block text-xs opacity-70 truncate">
                    {a.title}
                  </span>
                </span>
                <ChevronRight size={16} />
              </button>
              <FollowButton penName={a.name} compact />
            </div>
          ))}
        </div>
      ) : (
        <>
          {selected ? (
            <button
              className="mb-5 flex gap-2 items-center rounded-full bg-accent-shade-2 px-4 py-2"
              onClick={() => browse("")}
            >
              {selected.name}
              <X size={16} aria-label="Clear author filter" />
            </button>
          ) : (
            <p className="text-sm mb-5 opacity-70">
              Latest updates from your writers
            </p>
          )}
          {books.error ? (
            <button onClick={() => books.mutate()}>
              Retry loading stories
            </button>
          ) : !books.data ? (
            <p>Loading stories...</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6">
              {books.data.books.map((book) => (
                <Cover key={book.id} book={book} />
              ))}
            </div>
          )}
          {(page > 1 || books.data?.hasMore) && (
            <div className="flex items-center justify-center gap-6 mt-8">
              <button
                disabled={page <= 1}
                className="disabled:opacity-40"
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              {page}
              <button
                disabled={!books.data?.hasMore}
                className="disabled:opacity-40"
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
