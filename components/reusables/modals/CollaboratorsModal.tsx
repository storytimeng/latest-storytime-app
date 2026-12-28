"use client";

import React from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@heroui/button";
import { Avatar } from "@heroui/avatar";
import { Magnetik_Bold, Magnetik_Regular, Magnetik_Medium } from "@/lib/font";
import { FollowButton } from "../AuthorFollowing";
import { cn } from "@/lib/utils";

interface CollaboratorsModalProps {
  isOpen: boolean;
  onOpenChange: () => void;
  author: any;
  creatorPenName?: string;
  accounts?: { name: string }[];
  collaborators: string[] | null;
}

export const CollaboratorsModal: React.FC<CollaboratorsModalProps> = ({
  isOpen,
  onOpenChange,
  author,
  creatorPenName,
  accounts = [],
  collaborators,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      backdrop="blur"
      scrollBehavior="inside"
      classNames={{
        wrapper: "items-end sm:items-center",
        base: "m-0 sm:m-auto w-full sm:w-auto max-h-[85vh] sm:max-h-[90vh] rounded-b-none sm:rounded-b-lg bg-accent-shade-1 border-t border-primary-colour/10 sm:border border-primary-colour/10",
        header: "border-b border-primary-colour/10",
        footer: "border-t border-primary-colour/10",
        closeButton:
          "hover:bg-primary-colour/5 active:bg-primary-colour/10 text-primary-colour/70",
      }}
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="flex flex-col gap-1">
              <h2
                className={cn(
                  "text-xl text-primary-colour",
                  Magnetik_Bold.className,
                )}
              >
                Writers & Cast
              </h2>
            </ModalHeader>
            <ModalBody className="py-6">
              {[
                {
                  penName: creatorPenName,
                  name:
                    author?.penName ||
                    author?.name ||
                    [author?.firstName, author?.lastName]
                      .filter(Boolean)
                      .join(" ") ||
                    "Storytime writer",
                  role: "Original creator",
                },
                ...Array.from(
                  new Set(
                    (collaborators ?? [])
                      .map((n) => n.trim().toLowerCase())
                      .filter(
                        (n) => n && n !== author?.penName?.trim().toLowerCase(),
                      ),
                  ),
                ).map((tag) => {
                  const account = accounts.find(
                    (a) => a.name.trim().toLowerCase() === tag,
                  );
                  return {
                    penName: account?.name,
                    name:
                      account?.name ||
                      collaborators
                        ?.find((n) => n.trim().toLowerCase() === tag)
                        ?.trim() ||
                      tag,
                    role: "Contributor",
                  };
                }),
              ].map((person) => (
                <div
                  key={person.role + person.name}
                  className="flex items-center gap-3 py-3 border-b last:border-0 border-primary-colour/10 text-primary-colour"
                >
                  <Avatar
                    name={person.name[0]?.toUpperCase()}
                    className="shrink-0 w-10 h-10"
                  />
                  <div className="flex-1 min-w-0">
                    <p className={cn("break-words", Magnetik_Medium.className)}>
                      {person.name}
                    </p>
                    <p
                      className={cn(
                        "text-xs opacity-70",
                        Magnetik_Regular.className,
                      )}
                    >
                      {person.role}
                    </p>
                  </div>
                  {person.penName && (
                    <FollowButton penName={person.penName} compact />
                  )}
                </div>
              ))}
            </ModalBody>
            <ModalFooter>
              <Button
                color="danger"
                variant="light"
                onPress={onClose}
                className={cn(
                  "text-primary-colour/70 hover:text-primary-colour",
                  Magnetik_Medium.className,
                )}
              >
                Close
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};
