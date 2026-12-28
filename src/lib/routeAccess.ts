// Community and Support are public. Personal settings and programme pages require a session.
export const AUTH_RESTRICTED_PATHS = [
  "/pen",
  "/library",
  "/notification",
  "/profile",
  "/settings",
  "/new-story",
  "/edit-story",
  "/my-stories",
  "/downloads",
  "/premium",
  "/pricing",
  "/ambassador",
  "/setup",
  "/auth/setup",
] as const;

export function isAuthRestrictedPath(pathname: string, offline = false) {
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "");
  if (path === "/story" && pathname.includes("?")) {
    const query = new URLSearchParams(
      pathname.slice(pathname.indexOf("?") + 1).split("#")[0],
    );
    return !offline && query.get("mode") === "read" && !!query.get("id");
  }
  if (path === "/premium/callback") return false;
  if (/^\/story\/[^/]+\/read$/.test(path)) return !offline;
  if (offline && (path === "/downloads" || path === "/library")) return false;
  return AUTH_RESTRICTED_PATHS.some(
    (p) => path === p || path.startsWith(p + "/"),
  );
}

/** Only resume local app routes, including the exact chapter, filters and anchor. */
export function authDestination(href: string, origin: string): string | null {
  try {
    const url = new URL(href, origin);
    if (url.origin !== origin || url.pathname.startsWith("//")) return null;
    const target = url.pathname + url.search + url.hash;
    return isAuthRestrictedPath(target) ? target : null;
  } catch {
    return null;
  }
}

export function guestFallback(path: string) {
  if (/^\/story\/[^/]+\/read\/?$/.test(path))
    return path.replace(/\/read\/?$/, "");
  if (path.startsWith("/story?")) {
    const id = new URLSearchParams(path.slice(7)).get("id");
    if (id) return "/story?id=" + encodeURIComponent(id);
  }
  return "/home";
}
