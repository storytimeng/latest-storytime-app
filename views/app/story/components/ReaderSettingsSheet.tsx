"use client";

import React from "react";
import { Modal, ModalContent, ModalHeader, ModalBody } from "@heroui/modal";
import { Button } from "@heroui/button";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import {
  READER_FONT_OPTIONS,
  READER_THEME_STYLES,
  type ReaderLineHeight,
  type ReaderSettings,
  type ReaderTheme,
} from "@/src/hooks/useReaderSettings";
import { cn } from "@/lib/utils";

interface ReaderSettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onReset: () => void;
}

const LINE_HEIGHT_OPTIONS: Array<{ id: ReaderLineHeight; label: string }> = [
  { id: "compact", label: "Tight" },
  { id: "normal", label: "Normal" },
  { id: "relaxed", label: "Relaxed" },
];

export const ReaderSettingsSheet = React.memo(
  ({
    isOpen,
    onClose,
    settings,
    onUpdate,
    onReset,
  }: ReaderSettingsSheetProps) => {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        placement="bottom"
        backdrop="blur"
        classNames={{
          base: "bg-accent-shade-1 max-w-[28rem] md:max-w-lg w-full m-0 sm:m-auto rounded-t-2xl sm:rounded-2xl",
          header: "border-b border-light-grey-2 pb-3",
          body: "py-4 space-y-5",
        }}
      >
        <ModalContent>
          <ModalHeader className="flex items-center justify-between pr-10">
            <span className={`text-base text-primary-colour ${Magnetik_Bold.className}`}>
              Reading Appearance
            </span>
          </ModalHeader>

          <ModalBody>
            {/* Theme */}
            <div className="space-y-2">
              <p
                className={`text-xs uppercase tracking-wider text-primary-shade-4 ${Magnetik_Medium.className}`}
              >
                Page Theme
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(Object.keys(READER_THEME_STYLES) as ReaderTheme[]).map(
                  (themeId) => {
                    const style = READER_THEME_STYLES[themeId];
                    const active = settings.theme === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        onClick={() => onUpdate({ theme: themeId })}
                        className={cn(
                          "rounded-xl border-2 py-3 px-2 text-xs font-semibold transition-all",
                          style.swatchClass,
                          active
                            ? "ring-2 ring-complimentary-colour border-complimentary-colour"
                            : "opacity-85 hover:opacity-100",
                        )}
                      >
                        {style.label}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Font Family */}
            <div className="space-y-2">
              <p
                className={`text-xs uppercase tracking-wider text-primary-shade-4 ${Magnetik_Medium.className}`}
              >
                Font
              </p>
              <div className="grid grid-cols-2 gap-2">
                {READER_FONT_OPTIONS.map((font) => {
                  const active = settings.fontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdate({ fontFamily: font.id })}
                      style={
                        font.cssFamily ? { fontFamily: font.cssFamily } : undefined
                      }
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-sm transition-all text-left flex items-center justify-between",
                        active
                          ? "border-complimentary-colour bg-complimentary-colour/10 text-primary-colour font-semibold"
                          : "border-light-grey-2 bg-white/70 text-primary-shade-5 hover:bg-white",
                      )}
                    >
                      <span>{font.label}</span>
                      <span className="text-xs opacity-60">Aa</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Size */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p
                  className={`text-xs uppercase tracking-wider text-primary-shade-4 ${Magnetik_Medium.className}`}
                >
                  Text Size
                </p>
                <span
                  className={`text-xs text-primary-colour ${Magnetik_Medium.className}`}
                >
                  {settings.fontSize}px
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  isIconOnly
                  variant="bordered"
                  size="sm"
                  aria-label="Decrease text size"
                  isDisabled={settings.fontSize <= 14}
                  onPress={() =>
                    onUpdate({ fontSize: settings.fontSize - 1 })
                  }
                  className="border-light-grey-2 text-primary-colour"
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <div className="flex-1 text-center">
                  <span
                    className={`text-primary-colour ${Magnetik_Regular.className}`}
                    style={{
                      fontSize: `${Math.min(settings.fontSize, 22)}px`,
                    }}
                  >
                    Sample text
                  </span>
                </div>
                <Button
                  isIconOnly
                  variant="bordered"
                  size="sm"
                  aria-label="Increase text size"
                  isDisabled={settings.fontSize >= 26}
                  onPress={() =>
                    onUpdate({ fontSize: settings.fontSize + 1 })
                  }
                  className="border-light-grey-2 text-primary-colour"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Line Spacing */}
            <div className="space-y-2">
              <p
                className={`text-xs uppercase tracking-wider text-primary-shade-4 ${Magnetik_Medium.className}`}
              >
                Line Spacing
              </p>
              <div className="grid grid-cols-3 gap-2">
                {LINE_HEIGHT_OPTIONS.map((opt) => {
                  const active = settings.lineHeight === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdate({ lineHeight: opt.id })}
                      className={cn(
                        "rounded-xl border py-2 text-xs transition-all",
                        Magnetik_Medium.className,
                        active
                          ? "border-complimentary-colour bg-complimentary-colour text-white"
                          : "border-light-grey-2 bg-white/70 text-primary-colour hover:bg-white",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reset */}
            <Button
              variant="flat"
              size="sm"
              className="w-full bg-black/5 text-primary-colour"
              startContent={<RotateCcw className="w-3.5 h-3.5" />}
              onPress={onReset}
            >
              Reset to Default
            </Button>
          </ModalBody>
        </ModalContent>
      </Modal>
    );
  },
);

ReaderSettingsSheet.displayName = "ReaderSettingsSheet";
