"use client";

import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody } from "@heroui/modal";
import { Button } from "@heroui/button";
import { X, Clock, CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import {
  useDeletionRequests,
  type UserDeletionRequest,
} from "@/src/hooks/useDeletionRequests";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";

interface DeletionRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequestAgain?: (story: NonNullable<UserDeletionRequest["story"]>) => void;
}

const STATUS_BADGE: Record<
  UserDeletionRequest["status"],
  { label: string; className: string; icon: React.ReactNode }
> = {
  pending: {
    label: "Pending Review",
    className: "bg-amber-100 text-amber-800 border-amber-200",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  approved: {
    label: "Approved (Deleted)",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  rejected: {
    label: "Declined (Restored)",
    className: "bg-red-100 text-red-800 border-red-200",
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-gray-100 text-gray-700 border-gray-200",
    icon: <RotateCcw className="w-3.5 h-3.5" />,
  },
};

export const DeletionRequestsModal: React.FC<DeletionRequestsModalProps> = ({
  isOpen,
  onClose,
  onRequestAgain,
}) => {
  const { requests, isLoading, cancelRequest, cancellingId } =
    useDeletionRequests(isOpen);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      scrollBehavior="inside"
      placement="center"
      classNames={{
        backdrop: "bg-black/50",
        base: "bg-universal-white rounded-3xl max-w-[28rem] md:max-w-xl mx-4",
        closeButton: "hidden",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-light-grey-2">
          <h2
            className={`text-base text-primary-colour ${Magnetik_Bold.className}`}
          >
            Deletion Requests
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-primary-colour p-1"
            aria-label="Close deletion requests"
          >
            <X size={20} />
          </button>
        </ModalHeader>

        <ModalBody className="px-6 py-4 space-y-3">
          {isLoading ? (
            <div className="space-y-3 py-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-xl bg-accent-colour animate-pulse"
                />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p
                className={`text-sm text-primary-colour ${Magnetik_Medium.className}`}
              >
                No deletion requests yet
              </p>
              <p
                className={`text-xs text-primary-shade-3 ${Magnetik_Regular.className}`}
              >
                When you request deletion of a published story, you can track
                its status or cancel it here.
              </p>
            </div>
          ) : (
            requests.map((req) => {
              const badge = STATUS_BADGE[req.status] ?? STATUS_BADGE.pending;
              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl border border-light-grey-2 bg-accent-shade-1 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3
                        className={`text-sm text-primary-colour truncate ${Magnetik_Bold.className}`}
                      >
                        {req.story?.title || "Deleted Story"}
                      </h3>
                      <p
                        className={`text-[11px] text-primary-shade-3 ${Magnetik_Regular.className}`}
                      >
                        Requested{" "}
                        {new Date(req.requestedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border flex-shrink-0 ${badge.className} ${Magnetik_Medium.className}`}
                    >
                      {badge.icon}
                      {badge.label}
                    </span>
                  </div>

                  {req.reason && (
                    <p
                      className={`text-xs text-primary-colour/80 ${Magnetik_Regular.className}`}
                    >
                      <span className={Magnetik_Medium.className}>Reason:</span>{" "}
                      {req.reason}
                    </p>
                  )}

                  {req.status === "rejected" && req.rejectionReason && (
                    <p
                      className={`text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2 ${Magnetik_Regular.className}`}
                    >
                      <span className={Magnetik_Medium.className}>
                        Admin note:
                      </span>{" "}
                      {req.rejectionReason}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {req.status === "pending" && (
                      <Button
                        size="sm"
                        variant="bordered"
                        isLoading={cancellingId === req.id}
                        onPress={() => cancelRequest(req.id)}
                        className="rounded-full border-primary-colour text-primary-colour text-xs"
                      >
                        Cancel Request
                      </Button>
                    )}

                    {(req.status === "rejected" || req.status === "cancelled") &&
                      req.story &&
                      onRequestAgain && (
                        <Button
                          size="sm"
                          onPress={() => {
                            onClose();
                            onRequestAgain(req.story!);
                          }}
                          className="rounded-full bg-complimentary-colour text-white text-xs"
                        >
                          Request Again
                        </Button>
                      )}
                  </div>
                </div>
              );
            })
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
