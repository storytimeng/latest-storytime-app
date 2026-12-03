import NotificationView from "@/views/app/notification/notificationView";
import React, { Suspense } from "react";
import TabLayout from "@/views/app/TabLayout";
import { NotificationsPageSkeleton } from "@/components/skeletons/AppSkeletons";
const NotificationPage = () => {
  return (
    <TabLayout>
      <Suspense fallback={<NotificationsPageSkeleton />}>
        <NotificationView />
      </Suspense>
    </TabLayout>
  );
};

export default NotificationPage;
