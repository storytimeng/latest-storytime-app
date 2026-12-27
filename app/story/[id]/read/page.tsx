import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@heroui/skeleton";
import ReadStoryClient from "./client";
import { buildStoryMetadata } from "@/lib/seo/storyMetadata";

export function generateStaticParams() {
  return [{ id: "index" }];
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ chapterId?: string; episodeId?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return buildStoryMetadata(id ?? "", {
    isReader: true,
    chapterId: query?.chapterId,
    episodeId: query?.episodeId,
  });
}

export default async function ReadStoryPage({ params }: Props) {
  const { id } = await params;
  
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-accent-shade-1 p-4 space-y-4">
          <Skeleton className="w-full h-12 rounded-lg" />
          <Skeleton className="w-full h-96 rounded-lg" />
        </div>
      }
    >
      <ReadStoryClient storyId={id} />
    </Suspense>
  );
}
