import { IS_ANDROID } from "@/lib/platform";
import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import { Link } from "@heroui/link";
import clsx from "clsx";
import Script from "next/script";
import { APP_CONFIG } from "@/config/app";
import { MaxWidthWrapper } from "@/lib/maxWidthWrapper";
import { Providers } from "./providers";
import { PWAProvider } from "@/components/PWAProvider";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { SerwistProvider } from "@serwist/turbopack/react";

import { fontSans } from "@/config/fonts";
import { cn } from "@/lib/utils";
import { Magnetik_Medium } from "@/lib/font";
import LoadingOverlay from "@/components/reusables/customUI/loadingOverlay";
import { GenresPreloader } from "@/components/preloaders/GenresPreloader";
import { AppDataPreloader } from "@/components/preloaders/AppDataPreloader";
import { SupportModals } from "@/components/reusables/modals/SupportModals";
import { TabRoutePreloader } from "@/components/preloaders/TabRoutePreloader";
import { OfflineManager } from "@/components/OfflineManager";
import { PullToRefreshWrapper } from "@/components/PullToRefreshWrapper";
import { GoogleAnalyticsTracker } from "@/components/GoogleAnalyticsTracker";

export const metadata: Metadata = IS_ANDROID
  ? {
      title: "Storytime",
      description: "Storytime",
    }
  : {
      metadataBase: new URL(APP_CONFIG.url),
      title: {
        default: `${APP_CONFIG.name} - ${APP_CONFIG.shortDescription}`,
        template: `%s | ${APP_CONFIG.name}`,
      },
      description: APP_CONFIG.shortDescription,
      keywords: APP_CONFIG.keywords,
      applicationName: APP_CONFIG.name,
      authors: [{ name: APP_CONFIG.name, url: APP_CONFIG.url }],
      creator: APP_CONFIG.name,
      publisher: APP_CONFIG.name,
      manifest: "/manifest.json",
      appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: APP_CONFIG.name,
      },
      formatDetection: {
        telephone: false,
      },
      openGraph: {
        title: {
          default: `${APP_CONFIG.name} - ${APP_CONFIG.shortDescription}`,
          template: `%s | ${APP_CONFIG.name}`,
        },
        description: APP_CONFIG.shortDescription,
        url: APP_CONFIG.url,
        siteName: APP_CONFIG.name,
        images: [
          {
            url: `${APP_CONFIG.url}/opengraph-image`,
            width: 1200,
            height: 630,
            alt: `${APP_CONFIG.name} - Home To Budding Authors & Readers`,
          },
        ],
        type: "website",
        locale: APP_CONFIG.socialMeta.ogLocale,
      },
      twitter: {
        card: APP_CONFIG.socialMeta.twitterCard,
        site: APP_CONFIG.socialMeta.twitterSite,
        creator: APP_CONFIG.socialMeta.twitterSite,
        title: {
          default: `${APP_CONFIG.name} - ${APP_CONFIG.shortDescription}`,
          template: `%s | ${APP_CONFIG.name}`,
        },
        description: APP_CONFIG.shortDescription,
        images: [`${APP_CONFIG.url}/twitter-image`],
      },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
    };

export const viewport: Viewport = {
  themeColor: "#F8951D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = (
    <Providers themeProps={{ attribute: "class", defaultTheme: "light" }}>
      <PWAProvider>
        <GenresPreloader />
        {/* AppDataPreloader fires the heavy data hooks (profile,
            achievements, library, reading history, ambassador) on
            app start and again on auth / connectivity transitions.
            SWR dedupes with the consumer views, so the user lands
            on /library, /pen, and /profile with the data already
            in the SWR + state-cache layer. Renders no UI. */}
        <AppDataPreloader />
        <TabRoutePreloader />
        {/* PullToRefreshWrapper is mounted inside Providers/SWRConfig (it
            uses useSWRConfig) but OUTSIDE all fixed-position overlays so
            the pull-down gesture only drags the page content, not the
            navbar, offline banner, modals, or install prompt. The wrapper
            itself is a no-op on non-Android platforms. */}
        <PullToRefreshWrapper>
          <MaxWidthWrapper>{children}</MaxWidthWrapper>
        </PullToRefreshWrapper>
        <LoadingOverlay />
        <PWAInstallPrompt />
        <SupportModals />
        <OfflineManager />
      </PWAProvider>
    </Providers>
  );

  return (
    <html suppressHydrationWarning lang="en">
      <head>
        <meta name="msvalidate.01" content="1E776355B431E74E708C85C0685CE258" />
        <link
          rel="apple-touch-icon"
          sizes="192x192"
          href="/icons/icon-192x192.png"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "@id": "https://storytime.ng/#organization",
                name: "Storytime",
                url: "https://storytime.ng",
                logo: {
                  "@type": "ImageObject",
                  url: "https://storytime.ng/images/logo.png",
                  width: 85,
                  height: 28,
                },
                description:
                  "Storytime is the home for budding authors and curious readers. A cheerful community where stories are shared, skills are nurtured, and imagination comes alive.",
                sameAs: [
                  "https://twitter.com/storytimeng",
                  "https://instagram.com/storytimeng",
                  "https://facebook.com/storytimeng",
                  "https://tiktok.com/@storytimeng",
                  "https://youtube.com/@storytimeng",
                  "https://linkedin.com/company/storytimeng",
                ],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "@id": "https://storytime.ng/#website",
                url: "https://storytime.ng",
                name: "Storytime",
                description:
                  "Home To Budding Authors & Readers. Read, Write, & Grow.",
                publisher: { "@id": "https://storytime.ng/#organization" },
                potentialAction: {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate:
                      "https://storytime.ng/search?q={search_term_string}",
                  },
                  "query-input": "required name=search_term_string",
                },
              },
              {
                "@context": "https://schema.org",
                "@type": "WebApplication",
                "@id": "https://storytime.ng/#app",
                name: "Storytime",
                url: "https://storytime.ng",
                applicationCategory: "EntertainmentApplication",
                operatingSystem: "Web, iOS, Android",
                offers: {
                  "@type": "Offer",
                  price: "0",
                  priceCurrency: "USD",
                },
                publisher: { "@id": "https://storytime.ng/#organization" },
              },
            ]),
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          "m-auto min-h-screen bg-background bg-center bg-no-repeat scroll-smooth antialiased",
          Magnetik_Medium.className,
          Magnetik_Medium.variable,
        )}
      >
        {IS_ANDROID ? (
          content
        ) : (
          <SerwistProvider swUrl="/serwist/sw.js">{content}</SerwistProvider>
        )}

        {/* Microsoft Clarity - session recording and heatmaps */}

        {!IS_ANDROID && (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i+"?ref=bwt";
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window,document,"clarity","script","xd3cge82i5");`}
          </Script>
        )}

        {/* Google Analytics - loads after page is interactive, does not block render */}

        {!IS_ANDROID && APP_CONFIG.analytics.googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${APP_CONFIG.analytics.googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${APP_CONFIG.analytics.googleAnalyticsId}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
            <GoogleAnalyticsTracker
              gaId={APP_CONFIG.analytics.googleAnalyticsId}
            />
          </>
        )}
      </body>
    </html>
  );
}
