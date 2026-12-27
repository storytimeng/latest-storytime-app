"use client";

import React from "react";
import { Link } from "@/components/AppLink";
import { Card } from "@heroui/card";
import { Crown } from "lucide-react";
import { Magnetik_Regular, Magnetik_Bold } from "@/lib/font";
import { usePremiumFeatures } from "@/src/hooks/usePremiumFeatures";

interface PremiumBannerProps {
  title?: string;
  subtitle?: string;
  emoji?: string;
  icon?: React.ReactNode;
  className?: string;
  link?: string;
}

const PremiumBanner: React.FC<PremiumBannerProps> = ({
  title = "Go premium",
  subtitle = "To enjoy full benefit on Storytime",
  icon,
  className = "",
  link = "/premium",
}) => {
  const { isPremium, isLoading } = usePremiumFeatures();

  if (isPremium) {
    return null;
  }

  if (isLoading) {
    return (
      <div className={`block mb-4 ${className}`} aria-hidden>
        <div className="h-[72px] rounded-lg bg-[#FFEBD0]/60 animate-pulse" />
      </div>
    );
  }

  return (
    <Link href={link} className={`block mb-4 ${className}`}>
      <div className="bg-[#FFEBD0] rounded-lg shadow-xl transition-opacity hover:opacity-95">
        <Card className="bg-[#FFEBD0] border-none p-4 relative overflow-hidden rounded-lg cursor-pointer">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p
                  className={`text-[10px] text-grey-2 mb-[4px] ${Magnetik_Regular.className}`}
                >
                  {subtitle}
                </p>
              </div>
              <span
                className={`text-[14px] font-bold text-[#F8951D] ${Magnetik_Bold.className}`}
              >
                {title}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#F8951D]/15 flex items-center justify-center shrink-0">
              {icon ?? (
                <Crown
                  className="w-5 h-5 text-[#F8951D] fill-[#F8951D]"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
        </Card>
      </div>
    </Link>
  );
};

export default PremiumBanner;
