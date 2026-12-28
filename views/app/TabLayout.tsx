"use client";

import { Navbar } from "@/components/reusables";
import { PushNotificationPrompt } from "@/components/reusables/PushNotificationPrompt";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="bg-accent-shade-1 min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-3">
        <PushNotificationPrompt />
      </div>
      <div className="md:pt-0">{children}</div>
    </section>
  );
}
