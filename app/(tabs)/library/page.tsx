import { Suspense, lazy } from "react";
import { LibraryPageSkeleton } from "@/components/skeletons/AppSkeletons";
import TabLayout from "@/views/app/TabLayout";

// Lazy load library view directly (avoid @/views barrel bundle)
const NewLibraryView = lazy(() =>
  import("@/views/app/library/newLibraryView").then((mod) => ({
    default: mod.default,
  })),
);

const LibraryPage = () => {
  return (
    <TabLayout>
    <Suspense fallback={<LibraryPageSkeleton />}>
      <NewLibraryView />
    </Suspense>
    </TabLayout>
  );
};

export default LibraryPage;
