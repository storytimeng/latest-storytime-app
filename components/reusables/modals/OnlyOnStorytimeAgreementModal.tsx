"use client";

import React, { useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@heroui/button";
import { Crown, Check } from "lucide-react";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";

export const ONLY_ON_STORYTIME_AGREEMENT_VERSION = "1.0";

interface OnlyOnStorytimeAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: (acceptedMeta: { version: string; acceptedAt: string }) => void;
  readOnly?: boolean;
}

const CLAUSES = [
  {
    title: "1. Ownership of Intellectual Property",
    body: "You retain full ownership of your original story, characters, and underlying intellectual property.",
  },
  {
    title: "2. Exclusive Publishing Rights",
    body: "By selecting Only on Storytime, you grant Storytime exclusive digital serialization rights to publish this work on the Storytime platform.",
  },
  {
    title: "3. Duration of Exclusivity",
    body: "Exclusivity remains active while the story is enrolled in the Only on Storytime Premium catalog, subject to the applicable publishing term.",
  },
  {
    title: "4. Exiting the Agreement",
    body: "You may request removal from exclusivity by contacting Storytime editorial support, subject to the notice period in your signed terms.",
  },
  {
    title: "5. Royalty Eligibility & Calculation",
    body: "Verified Only on Storytime stories are eligible for annual royalties based on qualifying Premium readership and platform policy.",
  },
  {
    title: "6. Annual Royalty Payments",
    body: "Eligible royalties are reviewed and settled annually according to Storytime’s published payout schedule and minimum thresholds.",
  },
  {
    title: "7. Disqualification Conditions",
    body: "Stories found to contain plagiarized, AI-spammed, or previously published third-party content may be disqualified following editorial review.",
  },
  {
    title: "8. Breach of Exclusivity",
    body: "Publishing an enrolled exclusive story elsewhere without written permission may result in removal from the Premium catalog and forfeiture of accrued royalties.",
  },
];

export const OnlyOnStorytimeAgreementModal: React.FC<
  OnlyOnStorytimeAgreementModalProps
> = ({ isOpen, onClose, onAccept, readOnly = false }) => {
  const [checked, setChecked] = useState(false);

  const handleClose = () => {
    setChecked(false);
    onClose();
  };

  const handleAccept = () => {
    if (!checked || !onAccept) return;
    onAccept({
      version: ONLY_ON_STORYTIME_AGREEMENT_VERSION,
      acceptedAt: new Date().toISOString(),
    });
    setChecked(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="lg"
      scrollBehavior="inside"
      placement="center"
      backdrop="blur"
      classNames={{
        base: "bg-accent-shade-1 max-h-[85vh]",
        header: "border-b border-light-grey-2",
        footer: "border-t border-light-grey-2",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex items-center gap-2 pr-10">
          <Crown className="w-5 h-5 text-complimentary-colour shrink-0" />
          <div>
            <h2
              className={`text-base text-primary-colour ${Magnetik_Bold.className}`}
            >
              Only on Storytime - Exclusivity Agreement
            </h2>
            <p
              className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}
            >
              Version {ONLY_ON_STORYTIME_AGREEMENT_VERSION} · First chapter
              stays free as a preview
            </p>
          </div>
        </ModalHeader>

        <ModalBody className="space-y-3 py-4">
          <div className="bg-[#FFF4E6] p-3 border border-[#F3D9B5] rounded-xl text-[#5A3528] text-xs leading-relaxed">
            <strong>Only on Storytime</strong> stories are placed in our{" "}
            <strong>Premium</strong> catalog. Readers get Chapter/Episode 1 as a
            free preview; subsequent chapters require a Premium subscription.
          </div>

          <div className="space-y-2.5">
            {CLAUSES.map((clause) => (
              <div
                key={clause.title}
                className="bg-white p-3 border border-light-grey-2 rounded-xl"
              >
                <p
                  className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
                >
                  {clause.title}
                </p>
                <p
                  className={`text-xs text-primary-shade-4 mt-1 leading-relaxed ${Magnetik_Regular.className}`}
                >
                  {clause.body}
                </p>
              </div>
            ))}
          </div>

          {!readOnly && (
            <label className="flex items-start gap-2.5 pt-2 cursor-pointer select-none">
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => setChecked((prev) => !prev)}
                className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  checked
                    ? "bg-complimentary-colour border-complimentary-colour text-white"
                    : "bg-white border-light-grey-2"
                }`}
              >
                {checked && <Check className="w-3.5 h-3.5" />}
              </button>
              <span
                className={`text-xs text-primary-colour leading-snug ${Magnetik_Medium.className}`}
              >
                I confirm this story is original, not published exclusively
                elsewhere, and I accept the Only on Storytime agreement (v
                {ONLY_ON_STORYTIME_AGREEMENT_VERSION}).
              </span>
            </label>
          )}
        </ModalBody>

        <ModalFooter className="flex gap-2">
          {readOnly ? (
            <Button
              className="bg-primary-colour text-white"
              onPress={handleClose}
            >
              Close
            </Button>
          ) : (
            <>
              <Button
                variant="bordered"
                className="border-light-grey-2 text-primary-colour"
                onPress={handleClose}
              >
                Keep Free
              </Button>
              <Button
                className="bg-complimentary-colour text-white"
                isDisabled={!checked}
                onPress={handleAccept}
              >
                Accept &amp; Enable Exclusive
              </Button>
            </>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
