"use client";

import React, { useEffect, useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@heroui/button";
import { ArrowLeft, X } from "lucide-react";

const DELETION_REASONS = [
  "No longer want this story published",
  "Starting over / rewriting",
  "Published by mistake",
  "Duplicate story",
  "Copyright or ownership concern",
  "Other",
] as const;

export interface StoryToDeleteTarget {
  id: string | number;
  title: string;
  isDraft: boolean;
}

interface DeleteStoryModalProps {
  isOpen: boolean;
  story: StoryToDeleteTarget | null;
  isDeleting: boolean;
  canDelete: boolean;
  countdownDisplay: number;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}

export const DeleteStoryModal: React.FC<DeleteStoryModalProps> = ({
  isOpen,
  story,
  isDeleting,
  canDelete,
  countdownDisplay,
  onCancel,
  onConfirm,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [note, setNote] = useState<string>("");

  useEffect(() => {
    if (!isOpen) {
      setSelectedReason("");
      setNote("");
    }
  }, [isOpen]);

  const isDraft = story?.isDraft ?? true;
  const isOther = selectedReason === "Other";
  const noteTrimmed = note.trim();
  const isReasonValid =
    isDraft ||
    (selectedReason.length > 0 && (!isOther || noteTrimmed.length > 0));

  const handleConfirm = () => {
    if (isDraft) {
      onConfirm();
      return;
    }
    const combinedReason = isOther
      ? noteTrimmed
      : noteTrimmed
        ? `${selectedReason} - ${noteTrimmed}`
        : selectedReason;
    onConfirm(combinedReason);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      placement="bottom"
      classNames={{
        backdrop: "bg-black/50",
        base: "bg-universal-white rounded-t-3xl md:rounded-3xl m-0 md:m-auto mb-0 max-w-[28rem] md:max-w-xl mx-auto",
        closeButton: "hidden",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex justify-between items-center px-6 pt-6 pb-4">
          <button
            type="button"
            onClick={onCancel}
            className="text-primary-colour"
          >
            <ArrowLeft size={20} />
          </button>
          <h2 className="flex-1 body-text-small-medium-auto text-primary-colour text-center">
            {isDraft ? "Delete Story" : "Request Story Deletion"}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-primary-colour"
          >
            <X size={20} />
          </button>
        </ModalHeader>

        <ModalBody className="space-y-4 px-6 py-4">
          <p className="body-text-small-medium-auto text-primary-colour text-center">
            {isDraft
              ? "Are you sure you want to delete"
              : "Submit a deletion request for"}{" "}
            &ldquo;{story?.title}&rdquo;?
          </p>

          <p className="font-medium text-red-600 text-sm text-center">
            {isDraft
              ? "This action cannot be undone."
              : "Your story will be hidden immediately and submitted for admin deletion review."}
          </p>

          {!isDraft && (
            <div className="space-y-3 pt-2 text-left">
              <div>
                <label className="block mb-1 font-medium text-primary-colour text-xs">
                  Reason for deletion <span className="text-red-600">*</span>
                </label>
                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="px-3 py-2.5 border border-light-grey-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-complimentary-colour w-full text-primary-colour text-sm bg-accent-shade-1"
                >
                  <option value="">Select a reason...</option>
                  {DELETION_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 font-medium text-primary-colour text-xs">
                  {isOther
                    ? "Additional note (required)"
                    : "Additional note (optional)"}
                  {isOther && <span className="text-red-600"> *</span>}
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    isOther
                      ? "Please explain why you want to delete this story..."
                      : "Add any extra details for the review team (optional)..."
                  }
                  className="px-3 py-2 border border-light-grey-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-complimentary-colour w-full text-primary-colour placeholder:text-primary-shade-3 text-sm bg-accent-shade-1"
                />
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter className="flex gap-4 px-6 pt-2 pb-8">
          <Button
            onPress={handleConfirm}
            isLoading={isDeleting}
            isDisabled={!canDelete || isDeleting || !isReasonValid}
            className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 disabled:opacity-50 py-7 rounded-full body-text-small-medium-auto text-white text-base"
          >
            {canDelete
              ? isDraft
                ? "Yes, Delete"
                : "Submit Request"
              : `Yes (${countdownDisplay})`}
          </Button>
          <Button
            onPress={onCancel}
            className="flex-1 bg-transparent py-7 border-2 border-primary-colour rounded-full body-text-small-medium-auto text-primary-colour text-base"
          >
            No
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
