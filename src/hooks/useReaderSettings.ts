"use client";

import { useCallback, useEffect, useState } from "react";

export type ReaderTheme = "paper" | "sepia" | "night";
export type ReaderFontFamily = "default" | "serif" | "sans" | "mono";
export type ReaderLineHeight = "compact" | "normal" | "relaxed";

export interface ReaderSettings {
  fontSize: number; // px, 14–26
  fontFamily: ReaderFontFamily;
  lineHeight: ReaderLineHeight;
  theme: ReaderTheme;
}

const STORAGE_KEY = "storytime:reader-settings:v1";

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontSize: 16,
  fontFamily: "default",
  lineHeight: "relaxed",
  theme: "paper",
};

export const READER_FONT_OPTIONS: Array<{
  id: ReaderFontFamily;
  label: string;
  cssFamily: string;
}> = [
  {
    id: "default",
    label: "Default",
    cssFamily: "",
  },
  {
    id: "serif",
    label: "Serif",
    cssFamily: "Georgia, 'Times New Roman', Times, serif",
  },
  {
    id: "sans",
    label: "System Sans",
    cssFamily:
      "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
  {
    id: "mono",
    label: "Mono",
    cssFamily:
      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
  },
];

export const READER_LINE_HEIGHT_MAP: Record<ReaderLineHeight, string> = {
  compact: "1.55",
  normal: "1.8",
  relaxed: "2.05",
};

export const READER_THEME_STYLES: Record<
  ReaderTheme,
  {
    label: string;
    containerClass: string;
    headerClass: string;
    textClass: string;
    mutedClass: string;
    borderClass: string;
    swatchClass: string;
  }
> = {
  paper: {
    label: "Light",
    containerClass: "bg-accent-shade-1 text-primary-shade-5",
    headerClass: "bg-accent-shade-1/95 text-primary-colour",
    textClass: "text-primary-shade-5",
    mutedClass: "text-primary-shade-4",
    borderClass: "border-light-grey-2",
    swatchClass: "bg-[#FFF9F2] text-[#361B17] border-[#E8D5C0]",
  },
  sepia: {
    label: "Sepia",
    containerClass: "bg-[#F4ECD8] text-[#3B2E1E]",
    headerClass: "bg-[#F4ECD8]/95 text-[#3B2E1E]",
    textClass: "text-[#3B2E1E]",
    mutedClass: "text-[#6B573F]",
    borderClass: "border-[#DFD2B5]",
    swatchClass: "bg-[#F4ECD8] text-[#3B2E1E] border-[#C9B896]",
  },
  night: {
    label: "Dark",
    containerClass: "bg-[#151418] text-[#EAE6E1]",
    headerClass: "bg-[#151418]/95 text-[#EAE6E1]",
    textClass: "text-[#EAE6E1]",
    mutedClass: "text-[#A7A29C]",
    borderClass: "border-[#2D2B33]",
    swatchClass: "bg-[#151418] text-[#EAE6E1] border-[#3A3742]",
  },
};

export function useReaderSettings() {
  const [settings, setSettings] = useState<ReaderSettings>(
    DEFAULT_READER_SETTINGS,
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
      setSettings({
        fontSize:
          typeof parsed.fontSize === "number"
            ? Math.min(26, Math.max(14, parsed.fontSize))
            : DEFAULT_READER_SETTINGS.fontSize,
        fontFamily:
          parsed.fontFamily &&
          ["default", "serif", "sans", "mono"].includes(parsed.fontFamily)
            ? parsed.fontFamily
            : DEFAULT_READER_SETTINGS.fontFamily,
        lineHeight:
          parsed.lineHeight &&
          ["compact", "normal", "relaxed"].includes(parsed.lineHeight)
            ? parsed.lineHeight
            : DEFAULT_READER_SETTINGS.lineHeight,
        theme:
          parsed.theme && ["paper", "sepia", "night"].includes(parsed.theme)
            ? parsed.theme
            : DEFAULT_READER_SETTINGS.theme,
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<ReaderSettings>) => {
      setSettings((prev) => {
        const next: ReaderSettings = {
          ...prev,
          ...patch,
          fontSize:
            patch.fontSize !== undefined
              ? Math.min(26, Math.max(14, patch.fontSize))
              : prev.fontSize,
        };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    [],
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_READER_SETTINGS);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(DEFAULT_READER_SETTINGS),
      );
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
  };
}
