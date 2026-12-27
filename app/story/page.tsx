import type { Metadata } from "next";
import { Suspense } from "react";
import StoryClientPage from "./client";
import { buildStoryMetadata } from "@/lib/seo/storyMetadata";
import { IS_ANDROID } from "@/lib/platform";

type Props = {
  searchParams: Promise<{
    id?: string;
    chapterId?: string;
    episodeId?: string;
  }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  if (IS_ANDROID) {
    return { title: "Storytime" };
  }
  const query = await searchParams;
  const id = query?.id?.trim();
  if (!id) {
    return { title: "Story" };
  }
  return buildStoryMetadata(id, {
    chapterId: query?.chapterId,
    episodeId: query?.episodeId,
  });
}

export default function StoryPage() {
  return (
    <Suspense>
      <StoryClientPage />
    </Suspense>
  );
}
