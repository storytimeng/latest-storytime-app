import { Suspense } from "react";
import AllGenresClient from "./client";
import { AllGenresPageSkeleton } from "@/components/skeletons/AppSkeletons";

export default function Page() {
  return (
    <Suspense fallback={<AllGenresPageSkeleton />}>
      <AllGenresClient />
    </Suspense>
  );
}
