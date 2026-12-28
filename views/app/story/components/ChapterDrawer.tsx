"use client";

import { READER_THEME_STYLES, type ReaderTheme } from "@/src/hooks/useReaderSettings";
import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody } from "@heroui/modal";
import { Check, BookOpen } from "lucide-react";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { cn } from "@/lib/utils";

interface ChapterDrawerProps {
  readerTheme?: ReaderTheme;
  isOpen: boolean;
  onClose: () => void;
  storyTitle: string;
  navigationList: any[];
  selectedChapterId: string | null;
  partLabel: string;
  onSelectChapter: (chapterId: string) => void;
}

export const ChapterDrawer = React.memo(
  ({
    readerTheme = "paper",
    isOpen,
    onClose,
    storyTitle,
    navigationList,
    selectedChapterId,
    partLabel,
    onSelectChapter,
  }: ChapterDrawerProps) => {
    const theme = READER_THEME_STYLES[readerTheme];
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        placement="bottom"
        scrollBehavior="inside"
        backdrop="blur"
        classNames={{
          base: `${theme.containerClass} max-h-[75vh] m-0 sm:m-auto rounded-t-2xl sm:rounded-2xl max-w-[28rem] md:max-w-lg w-full`,
          header: "border-b border-current/20 pb-3",
          body: "py-2 px-0",
        }}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-0.5 pr-10">
            <div className="flex items-center gap-2 text-inherit">
              <BookOpen className="w-4 h-4 text-complimentary-colour shrink-0" />
              <span className={`text-base truncate ${Magnetik_Bold.className}`}>
                {storyTitle}
              </span>
            </div>
            <p
              className={`text-xs text-inherit ${Magnetik_Regular.className}`}
            >
              {navigationList.length}{" "}
              {navigationList.length === 1
                ? partLabel
                : `${partLabel}s`}
            </p>
          </ModalHeader>

          <ModalBody>
            <div className="divide-y divide-light-grey-2/70">
              {navigationList.map((item: any, idx: number) => {
                const isCurrent = item.id === selectedChapterId;
                const number = item.chapterNumber ?? item.episodeNumber ?? idx + 1;
                const title = item.title?.trim() || `${partLabel} ${number}`;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectChapter(item.id);
                      onClose();
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors",
                      isCurrent
                        ? "bg-complimentary-colour/10 text-complimentary-colour"
                        : "text-inherit hover:bg-black/5",
                    )}
                  >
                    <span
                      className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0",
                        Magnetik_Medium.className,
                        isCurrent
                          ? "bg-complimentary-colour text-white"
                          : "bg-primary-colour/10 text-inherit",
                      )}
                    >
                      {number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-sm truncate",
                          isCurrent
                            ? Magnetik_Bold.className
                            : Magnetik_Medium.className,
                        )}
                      >
                        {title}
                      </p>
                      {item.isCompleted && (
                        <p className="text-[11px] text-green-600 mt-0.5">
                          Completed
                        </p>
                      )}
                    </div>
                    {isCurrent && (
                      <Check className="w-4 h-4 text-complimentary-colour shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
    );
  },
);

ChapterDrawer.displayName = "ChapterDrawer";
