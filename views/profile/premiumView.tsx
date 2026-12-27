"use client";

import React, { useState } from "react";
import { Button } from "@heroui/button";
import { Modal, ModalContent } from "@heroui/modal";
import { ArrowLeft, Volume2, Download, Bookmark, Loader2 } from "lucide-react";
import { Link } from "@/components/AppLink";
import Image from "next/image";
import {
  Magnetik_Medium,
  Magnetik_Regular,
  Magnetik_SemiBold,
} from "@/lib/font";
import { reactivateSubscription } from "@/src/lib/subscriptions";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";
import { useAuthStore } from "@/src/stores/useAuthStore";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import CancelPremiumModal from "@/components/reusables/customUI/CancelPremiumModal";
import SubscriptionUpgradePanel from "@/components/reusables/customUI/SubscriptionUpgradePanel";
import { AndroidPricingNotice } from "@/components/premium/AndroidPricingNotice";
import { isNativeAndroid } from "@/lib/platform";
import { showToast } from "@/lib/showNotification";

const features = [
  {
    icon: <Bookmark className="w-6 h-6 text-complimentary-colour" />,
    title: "Exclusive Premium Stories",
    description:
      "Access full stories marked Only on Storytime. Enjoy the first-chapter free preview before unlocking the rest with Premium.",
  },
  {
    icon: <Volume2 className="w-6 h-6 text-complimentary-colour" />,
    title: "Listen to Stories",
    description:
      "Enjoy studio-quality narration and listen to your favourite stories wherever and whenever you choose.",
  },
  {
    icon: <Download className="w-6 h-6 text-complimentary-colour" />,
    title: "Download for Offline Reading",
    description:
      "Download supported stories and keep reading even without an active internet connection.",
  },
];

const COMPARISON_ROWS = [
  { feature: "Browse all stories & genres", free: "Yes", premium: "Yes" },
  { feature: "Read Free stories in full", free: "Yes", premium: "Yes" },
  {
    feature: "Only on Storytime Chapter 1 preview",
    free: "Yes",
    premium: "Yes",
  },
  { feature: "Full Only on Storytime stories", free: "-", premium: "Included" },
  { feature: "Natural voice narration", free: "-", premium: "Included" },
  { feature: "Offline chapter downloads", free: "-", premium: "Included" },
];

function formatExpiryDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const PremiumView = () => {
  if (isNativeAndroid()) {
    return <AndroidPricingNotice />;
  }

  const { isAuthenticated } = useAuthStore();
  const openAuthModal = useAuthModalStore((state) => state.openModal);
  const {
    isPremium,
    isLoading: premiumLoading,
    premiumExpiresAt,
    isSubscriptionCancelled,
    currentPlanCode,
    refreshPremiumStatus,
  } = usePremiumFeatures();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReactivating, setIsReactivating] = useState(false);

  const showNewCheckout = !isPremium && !premiumLoading;
  const showUpgrade = isPremium && !premiumLoading;

  const handleOpenCancelModal = () => {
    if (!isAuthenticated()) {
      openAuthModal("login");
      return;
    }
    setIsCancelModalOpen(true);
  };

  const handleReactivate = async () => {
    if (!isAuthenticated()) {
      openAuthModal("login");
      return;
    }

    setIsReactivating(true);
    try {
      const result = await reactivateSubscription();
      refreshPremiumStatus();
      showToast({
        type: "success",
        message: result.message,
        duration: 4000,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to reactivate subscription";
      showToast({ type: "error", message });
    } finally {
      setIsReactivating(false);
    }
  };

  return (
    <div className="mx-auto px-0 md:px-6 max-w-[28rem] md:max-w-2xl lg:max-w-4xl min-h-screen bg-accent-shade-1">
      <div className="px-4 pt-5 pb-4">
        <div className="flex items-center gap-4">
          <Link href="/home">
            <ArrowLeft className="w-6 h-6 text-primary-colour" />
          </Link>
        </div>
      </div>

      <div className="space-y-8 px-4 pb-24">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="relative w-24 h-24">
            <Image
              src="/images/logo.png"
              alt="Storytime Logo"
              fill
              className="object-contain"
              priority
            />
          </div>

          <p className="font-bold text-[11px] text-complimentary-colour uppercase tracking-wider">
            Storytime Premium
          </p>
          <h1
            className={`text-2xl text-primary-colour ${Magnetik_SemiBold.className}`}
          >
            Experience more with Storytime.
          </h1>
          <p
            className={`text-sm text-primary-shade-4 max-w-md ${Magnetik_Regular.className}`}
          >
            Unlock more stories and enjoy a richer reading experience.
          </p>

          {premiumLoading && isAuthenticated() && (
            <Loader2 className="w-5 h-5 text-complimentary-colour animate-spin" />
          )}

          {isPremium && !premiumLoading && (
            <p
              className={`text-sm text-complimentary-colour leading-relaxed max-w-[16rem] ${Magnetik_Medium.className}`}
            >
              {isSubscriptionCancelled
                ? `Premium access continues until ${
                    premiumExpiresAt
                      ? formatExpiryDate(premiumExpiresAt)
                      : "your period ends"
                  }. Your subscription is cancelled.`
                : `Your Premium membership is active${
                    premiumExpiresAt
                      ? ` until ${formatExpiryDate(premiumExpiresAt)}`
                      : ""
                  }.`}
            </p>
          )}
        </div>

        <div className="space-y-6">
          {features.map((feature, index) => (
            <div key={index} className="flex items-start gap-4">
              <div className="flex flex-shrink-0 justify-center items-center bg-complimentary-colour/10 rounded-lg w-12 h-12">
                {feature.icon}
              </div>
              <div className="flex-1">
                <h3
                  className={`text-md text-primary-colour mb-1 ${Magnetik_SemiBold.className}`}
                >
                  {feature.title}
                </h3>
                <p
                  className={`text-primary-shade-4 text-sm ${Magnetik_Regular.className}`}
                >
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-light-grey-2 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-3 bg-black/[0.03] px-4 py-2.5 font-semibold text-primary-colour text-xs">
            <span>Feature</span>
            <span className="text-center">Free</span>
            <span className="text-complimentary-colour text-center">
              Premium
            </span>
          </div>
          <div className="divide-y divide-light-grey-2/70">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.feature}
                className="items-center grid grid-cols-3 px-4 py-2.5 text-xs"
              >
                <span
                  className={`text-primary-colour pr-2 ${Magnetik_Regular.className}`}
                >
                  {row.feature}
                </span>
                <span className="text-primary-shade-4 text-center">
                  {row.free}
                </span>
                <span
                  className={`text-center text-complimentary-colour ${Magnetik_Medium.className}`}
                >
                  {row.premium}
                </span>
              </div>
            ))}
          </div>
        </div>

        {showNewCheckout && (
          <SubscriptionUpgradePanel variant="new" showHeading />
        )}

        {showUpgrade && (
          <SubscriptionUpgradePanel
            variant="upgrade"
            currentPlanCode={currentPlanCode}
            showHeading
          />
        )}

        <div className="space-y-6 text-center">
          {showNewCheckout ? (
            <p
              className={`text-primary-shade-4 text-xs leading-relaxed ${Magnetik_Regular.className}`}
            >
              Total price and exact access duration (30, 180, or 365 days) are
              shown before payment. Cancel anytime from Settings. For billing or
              refund help, contact Storytime Support.
            </p>
          ) : (
            isPremium &&
            !premiumLoading && (
              <>
                <p
                  className={`text-primary-colour text-[14px] ${Magnetik_Medium.className}`}
                >
                  {isSubscriptionCancelled
                    ? "You can reactivate anytime before your access ends."
                    : "Enjoy unlimited access to your Premium benefits."}
                </p>
                <Button
                  as={Link}
                  href="/home"
                  className={`w-full bg-primary-shade-6 text-universal-white py-4 text-lg ${Magnetik_Medium.className}`}
                  size="lg"
                >
                  Start reading
                </Button>
                {isSubscriptionCancelled ? (
                  <Button
                    variant="bordered"
                    className={`w-full border-complimentary-colour text-complimentary-colour ${Magnetik_Medium.className}`}
                    onPress={handleReactivate}
                    isLoading={isReactivating}
                    isDisabled={isReactivating}
                  >
                    Reactivate subscription
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenCancelModal}
                    className={`text-sm text-primary-shade-4 hover:text-primary-colour transition-colors ${Magnetik_Regular.className}`}
                  >
                    Cancel subscription
                  </button>
                )}
              </>
            )
          )}
        </div>
      </div>

      <Modal
        isOpen={isCancelModalOpen}
        onOpenChange={setIsCancelModalOpen}
        placement="center"
        scrollBehavior="inside"
      >
        <ModalContent>
          {(onClose) => (
            <CancelPremiumModal
              isOpen={isCancelModalOpen}
              premiumExpiresAt={premiumExpiresAt}
              onClose={onClose}
              onCancelled={refreshPremiumStatus}
            />
          )}
        </ModalContent>
      </Modal>
    </div>
  );
};

export default PremiumView;
