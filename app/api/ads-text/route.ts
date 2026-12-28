export async function GET() {
  const base =
    process.env.ADS_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "https://back.storytime.ng";
  try {
    const response = await fetch(base.replace(/\/$/, "") + "/app-config/ads", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error();
    const payload = await response.json();
    const config = payload.data ?? payload;
    const id =
      config.publisherId ||
      config.home?.publisherId ||
      config.reader?.publisherId;
    return new Response(
      /^ca-pub-\d{16}$/.test(id)
        ? "google.com, " + id.slice(3) + ", DIRECT, f08c47fec0942fa0\n"
        : "",
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
