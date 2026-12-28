// Cache only immutable public Cloudinary uploads and their Next image sizes.
export function cacheableCover(url: URL, origin: string) {
  const source =
    url.origin === origin && url.pathname === "/_next/image"
      ? url.searchParams.get("url")
      : url.href;
  if (!source?.startsWith("https://res.cloudinary.com/")) return false;
  try {
    const image = new URL(source);
    return (
      !image.search &&
      /^\/[\w-]+\/image\/upload\/(?:[^/]+\/)*v\d+\//.test(image.pathname) &&
      !/\/(?:story|user)_[0-9a-f-]{36}_/i.test(image.pathname)
    );
  } catch {
    return false;
  }
}
