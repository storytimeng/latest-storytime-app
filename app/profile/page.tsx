import React, { Suspense } from "react";
import { ProfileView } from "@/views";
import { ProfilePageSkeleton } from "@/components/skeletons/AppSkeletons";

const ProfilePage = () => {
  return (
    <Suspense fallback={<ProfilePageSkeleton />}>
      <ProfileView />
    </Suspense>
  );
};

export default ProfilePage;
