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
  if (path === "/premium/callback") return false;
  if (/^\/story\/[^/]+\/read$/.test(path)) return !offline;
  if (offline && (path === "/downloads" || path === "/library")) return false;
  return AUTH_RESTRICTED_PATHS.some(
    (p) => path === p || path.startsWith(p + "/"),
  );
}
