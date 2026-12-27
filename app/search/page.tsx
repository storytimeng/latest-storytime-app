import React, { Suspense } from "react";
import { Metadata } from "next";
import { searchView as SearchView } from "@/views";
import { SearchPageSkeleton } from "@/components/skeletons/AppSkeletons";
import { APP_CONFIG } from "@/config/app";

export const metadata: Metadata = {
  title: "Search Stories",
  description: "Search thousands of stories on Storytime by title, author, or genre. Discover African fiction, romance, thriller, drama and more.",
  alternates: { canonical: `${APP_CONFIG.url}/search` },
  openGraph: {
    title: "Search Stories on Storytime",
    description: "Search thousands of stories on Storytime by title, author, or genre.",
    url: `${APP_CONFIG.url}/search`,
    siteName: APP_CONFIG.name,
    images: [{ url: `${APP_CONFIG.url}/opengraph-image`, width: 1200, height: 630, alt: "Search Stories on Storytime" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Search Stories on Storytime",
    description: "Search thousands of stories on Storytime by title, author, or genre.",
    images: [`${APP_CONFIG.url}/twitter-image`],
  },
};

const SearchPage = () => {
  return (
    <div>
      <Suspense fallback={<SearchPageSkeleton />}>
        <SearchView />
      </Suspense>
    </div>
  );
};

export default SearchPage;
