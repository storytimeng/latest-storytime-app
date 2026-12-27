"use client";

import React, { useState } from "react";
import { ModalHeader, ModalBody } from "@heroui/modal";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useUserAchievements } from "@/src/hooks/useUserAchievements";
import { Skeleton } from "@heroui/skeleton";
import { ChevronLeft, Lock, Download, Award } from "lucide-react";
import { Button } from "@heroui/button";
import Image from "next/image";

const CERTIFICATE_MILESTONES = [
  1, 3, 5, 10, 20, 30, 50, 75, 100, 200, 300, 500, 1000, 2000, 5000,
].map((count) => ({
  id: `${count}_stories_written`,
  count: String(count),
  milestone: count,
  name: `${count.toLocaleString()} ${count === 1 ? "Story" : "Stories"} Written`,
}));

const parseCertificate = (cert: any) => {
  const cleanId = String(cert.id || "").replace(/[{}]/g, "");
  const countMatch = cleanId.match(/^(\d+)/);
  const count = countMatch ? countMatch[1] : "";
  const numeric = Number(count) || 0;
  return {
    ...cert,
    id: cleanId,
    count,
    milestone: numeric,
    name:
      numeric > 0
        ? `${numeric.toLocaleString()} ${numeric === 1 ? "Story" : "Stories"} Written`
        : cleanId.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
  };
};

const CertificateCard = ({
  certificate,
  isLocked = false,
  onClick,
}: {
  certificate: any;
  isLocked?: boolean;
  onClick?: () => void;
}) => {
  const hasImage = Boolean(certificate.imageUrl) && !isLocked;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`flex flex-col text-left rounded-xl border overflow-hidden transition-all duration-200 ${
        isLocked
          ? "bg-white/40 border-light-grey-2/70 opacity-65 cursor-default"
          : "bg-white border-light-grey-2 hover:border-complimentary-colour/60 hover:shadow-md cursor-pointer"
      }`}
    >
      <div
        className={`relative w-full aspect-[3/2] flex items-center justify-center overflow-hidden ${
          hasImage
            ? "bg-[#FFF8F0]"
            : isLocked
              ? "bg-black/5"
              : "bg-gradient-to-br from-[#FFF3E0] to-[#FFE2BC]"
        }`}
      >
        {hasImage ? (
          <Image
            src={certificate.imageUrl}
            alt={certificate.name}
            fill
            sizes="240px"
            className="object-cover"
          />
        ) : (
          <div className="flex flex-col justify-center items-center gap-1 p-3 text-center">
            {isLocked ? (
              <Lock size={20} className="text-primary-shade-3" />
            ) : (
              <Award size={26} className="text-complimentary-colour" />
            )}
            <span
              className={`text-lg text-primary-colour ${Magnetik_Bold.className}`}
            >
              {certificate.count || "-"}
            </span>
          </div>
        )}
      </div>

      <div className="p-2.5">
        <p
          className={`text-xs text-primary-colour truncate ${Magnetik_Bold.className}`}
        >
          {certificate.name}
        </p>
        <p
          className={`text-[11px] text-primary-shade-4 mt-0.5 ${Magnetik_Regular.className}`}
        >
          {isLocked
            ? `Publish ${Number(certificate.milestone || 0).toLocaleString()} ${Number(certificate.milestone) === 1 ? "story" : "stories"}`
            : "Author Certificate"}
        </p>
      </div>
    </button>
  );
};

export const CertificateModal = () => {
  const { certificates, isLoading } = useUserAchievements();
  const [selectedCertificate, setSelectedCertificate] = useState<any>(null);

  const earnedCertificates = Array.from(
    new Map(certificates.map(parseCertificate).map((c) => [c.id, c])).values(),
  );

  const earnedCounts = new Set(
    earnedCertificates.map((c: any) => c.milestone).filter(Boolean),
  );
  const upcomingCertificates = CERTIFICATE_MILESTONES.filter(
    (m) => !earnedCounts.has(m.milestone),
  );

  if (isLoading) {
    return (
      <>
        <ModalHeader className="flex flex-col gap-1">
          <h2 className={`text-xl ${Magnetik_Bold.className}`}>Certificates</h2>
        </ModalHeader>
        <ModalBody className="pb-6">
          <div className="gap-3 grid grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="rounded-xl aspect-[3/2]" />
            ))}
          </div>
        </ModalBody>
      </>
    );
  }

  if (selectedCertificate) {
    const issuedDate = selectedCertificate.issuedAt
      ? new Date(selectedCertificate.issuedAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

    return (
      <>
        <ModalHeader className="flex items-center gap-2 pb-3 border-light-grey-2 border-b">
          <Button
            isIconOnly
            variant="light"
            size="sm"
            aria-label="Back to certificates"
            onPress={() => setSelectedCertificate(null)}
          >
            <ChevronLeft size={20} />
          </Button>
          <h2
            className={`text-lg text-primary-colour flex-1 truncate ${Magnetik_Bold.className}`}
          >
            {selectedCertificate.name}
          </h2>
        </ModalHeader>
        <ModalBody className="space-y-5 py-5 max-h-[68vh] overflow-y-auto">
          <div className="relative flex justify-center items-center bg-[#FFF8F0] shadow-sm border border-light-grey-2 rounded-xl aspect-[3/2] overflow-hidden">
            {selectedCertificate.imageUrl ? (
              <Image
                src={selectedCertificate.imageUrl}
                alt={selectedCertificate.name}
                fill
                sizes="480px"
                className="object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 p-6 text-center">
                <Award size={44} className="text-complimentary-colour" />
                <p
                  className={`text-lg text-primary-colour ${Magnetik_Bold.className}`}
                >
                  {selectedCertificate.name}
                </p>
                <p
                  className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
                >
                  Official Storytime Author Certificate
                </p>
              </div>
            )}
          </div>

          {issuedDate && (
            <div className="bg-white px-4 py-3 border border-light-grey-2 rounded-xl text-center">
              <p
                className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
              >
                Issued on {issuedDate}
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="bordered"
              className="flex-1 border-light-grey-2 text-primary-colour"
              onPress={() => setSelectedCertificate(null)}
            >
              <span className={Magnetik_Medium.className}>Close</span>
            </Button>
            {selectedCertificate.imageUrl && (
              <Button
                className="flex-1 bg-primary-colour text-white"
                startContent={<Download size={16} />}
                onPress={() => {
                  window.open(
                    selectedCertificate.imageUrl,
                    "_blank",
                    "noopener,noreferrer",
                  );
                }}
              >
                <span className={Magnetik_Medium.className}>Download</span>
              </Button>
            )}
          </div>
        </ModalBody>
      </>
    );
  }

  return (
    <>
      <ModalHeader className="flex flex-col gap-0.5 pb-3 border-light-grey-2 border-b">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-complimentary-colour" />
          <h2
            className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
          >
            Certificates
          </h2>
        </div>
        <p
          className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
        >
          {earnedCertificates.length} of {CERTIFICATE_MILESTONES.length} earned
        </p>
      </ModalHeader>
      <ModalBody className="space-y-6 py-4 max-h-[68vh] overflow-y-auto">
        {earnedCertificates.length > 0 ? (
          <div>
            <h3
              className={`text-xs uppercase tracking-wider text-primary-shade-4 mb-3 ${Magnetik_Medium.className}`}
            >
              Earned
            </h3>
            <div className="gap-3 grid grid-cols-2 sm:grid-cols-3">
              {earnedCertificates.map((cert: any) => (
                <CertificateCard
                  key={cert.id}
                  certificate={cert}
                  onClick={() => setSelectedCertificate(cert)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white/60 p-6 border border-light-grey-2 border-dashed rounded-2xl text-center">
            <p
              className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
            >
              No certificates earned yet
            </p>
            <p
              className={`text-xs text-primary-shade-4 mt-1 ${Magnetik_Regular.className}`}
            >
              Publish your first story to earn your first author certificate.
            </p>
          </div>
        )}

        {upcomingCertificates.length > 0 && (
          <div>
            <h3
              className={`text-xs uppercase tracking-wider text-primary-shade-4 mb-3 flex items-center gap-1.5 ${Magnetik_Medium.className}`}
            >
              Upcoming Milestones <Lock size={12} />
            </h3>
            <div className="gap-3 grid grid-cols-2 sm:grid-cols-3">
              {upcomingCertificates.map((cert) => (
                <CertificateCard key={cert.id} certificate={cert} isLocked />
              ))}
            </div>
          </div>
        )}
      </ModalBody>
    </>
  );
};
