import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_CONFIG } from "@/config/app";

export const runtime = "nodejs";
export const alt = `${APP_CONFIG.name} - ${APP_CONFIG.shortDescription}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function readPublicFile(filePath: string): Buffer | null {
  try {
    return readFileSync(filePath);
  } catch {
    return null;
  }
}

export default function OgImage() {
  const bannerBuf = readPublicFile(
    join(/*turbopackIgnore: true*/ process.cwd(), "public", "images", "banner.png"),
  );
  const owlBuf = readPublicFile(
    join(
      /*turbopackIgnore: true*/ process.cwd(),
      "public",
      "images",
      "storytime-fallback.png",
    ),
  );
  const bannerLogo = bannerBuf
    ? `data:image/png;base64,${bannerBuf.toString("base64")}`
    : null;
  const owlIcon = owlBuf
    ? `data:image/png;base64,${owlBuf.toString("base64")}`
    : null;
  const magnetikMedium = readPublicFile(
    join(
      /*turbopackIgnore: true*/ process.cwd(),
      "public",
      "fonts",
      "GeneralSans",
      "Magnetik-Medium.otf",
    ),
  );
  const magnetikBold = readPublicFile(
    join(
      /*turbopackIgnore: true*/ process.cwd(),
      "public",
      "fonts",
      "GeneralSans",
      "Magnetik-Bold.otf",
    ),
  );

  const fonts = [
    ...(magnetikMedium
      ? [
          {
            name: "Magnetik",
            data: magnetikMedium,
            weight: 500 as const,
            style: "normal" as const,
          },
        ]
      : []),
    ...(magnetikBold
      ? [
          {
            name: "Magnetik",
            data: magnetikBold,
            weight: 700 as const,
            style: "normal" as const,
          },
        ]
      : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #FFF3E0 0%, #FFE2BC 55%, #F7C68E 100%)",
          padding: "56px 72px",
          fontFamily: fonts.length ? "Magnetik, sans-serif" : "sans-serif",
          position: "relative",
        }}
      >
        {/* Top brand accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 12,
            background: "#F8951D",
            display: "flex",
          }}
        />

        {/* Soft radial warmth matching StoryCoverImage fallback */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at 50% 42%, rgba(248,149,29,0.20), transparent 64%)",
            display: "flex",
          }}
        />

        {/* Storytime wordmark logo (or owl fallback if banner missing) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 32,
          }}
        >
          {bannerLogo ? (
            <img
              src={bannerLogo}
              alt="Storytime"
              width={520}
              height={176}
              style={{ objectFit: "contain" }}
            />
          ) : owlIcon ? (
            <img
              src={owlIcon}
              alt="Storytime"
              width={140}
              height={140}
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div
              style={{
                fontSize: 80,
                fontWeight: 700,
                color: "#361B17",
              }}
            >
              Storytime
            </div>
          )}
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: 34,
            fontWeight: 700,
            color: "#361B17",
            textAlign: "center",
            maxWidth: 860,
            lineHeight: 1.3,
          }}
        >
          Home To Budding Authors &amp; Readers
        </div>

        {/* Short brand divider */}
        <div
          style={{
            width: 84,
            height: 5,
            borderRadius: 999,
            background: "#F8951D",
            margin: "24px 0",
            display: "flex",
          }}
        />

        {/* Domain pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "#361B17",
            color: "#FFEBD0",
            borderRadius: 999,
            padding: "12px 28px",
            fontSize: 22,
            fontWeight: 500,
          }}
        >
          <span>Read, Write &amp; Grow</span>
          <span style={{ color: "#F8951D" }}>•</span>
          <span>storytime.ng</span>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fonts.length ? { fonts } : {}),
    },
  );
}
