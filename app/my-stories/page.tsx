import { Suspense } from "react";
import { MyStoriesView } from "@/views";
import { MyStoriesPageSkeleton } from "@/components/skeletons/AppSkeletons";

const MyStoriesPage = () => {
  return (
    <Suspense fallback={<MyStoriesPageSkeleton />}>
      <MyStoriesView />
    </Suspense>
  );
};

export default MyStoriesPage;
