// The sample is a separate public screen. The full reader stays gated.
export function previewHref(story: string) {
  return "/story?" + new URLSearchParams({ id: story, mode: "preview" });
}

export function guestReadTarget(
  story: string,
  selected?: string,
  first?: string,
  mode?: "read" | "listen",
) {
  return mode !== "listen" && (!selected || selected === first)
    ? previewHref(story)
    : null;
}

export function previewAfterDismiss(target: string | null, current: string) {
  if (!target?.startsWith("/") || target.startsWith("//")) return null;
  const page = new URL(current);
  const url = new URL(target, page.origin);
  const path = url.pathname.replace(/\/+$/, "");
  const id =
    path === "/story" && url.searchParams.get("mode") === "read"
      ? url.searchParams.get("id")
      : /^\/story\/([\w-]+)\/read$/.exec(path)?.[1];
  if (!id || !/^[\w-]+$/.test(id) || url.origin !== page.origin) return null;
  if (
    page.pathname.replace(/\/+$/, "") === "/story" &&
    page.searchParams.get("id") === id &&
    page.searchParams.get("mode") === "preview"
  )
    return null;
  return previewHref(id);
}
