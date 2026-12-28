"use client";

import { READER_THEME_STYLES, type ReaderTheme } from "@/src/hooks/useReaderSettings";
import React, { useCallback, useMemo, useState } from "react";
import { Button } from "@heroui/button";
import { Slider } from "@heroui/slider";
import { Popover, PopoverTrigger, PopoverContent } from "@heroui/popover";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Headphones,
  Loader2,
  Mic,
  RotateCcw,
  RotateCw,
  AlertCircle,
} from "lucide-react";
import { Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import {
  useTTSStore,
  formatDuration,
  PLAYBACK_RATES,
} from "@/src/stores/useTTSStore";
import { PremiumGate } from "@/components/reusables/PremiumGate";
import { useStoryAudioVoices } from "@/src/hooks/useStoryAudioVoices";

interface StoryAudioBarProps {
  readerTheme?: ReaderTheme;
  isVisible: boolean;
  isLoading?: boolean;
  error?: string | null;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSeek: (seconds: number) => void;
  currentIndex?: number;
  totalChapters?: number;
  onPreviousChapter?: () => void;
  onNextChapter?: () => void;
  partLabel?: string;
  /** True when server narration is unavailable/missing and user can fall back to device TTS */
  usingDeviceTtsFallback?: boolean;
  serverAudioUnavailable?: boolean;
  onUseDeviceTts?: () => void;
  onSwitchBackToNatural?: () => void;
}

export const StoryAudioBar = React.memo(
  ({
    readerTheme = "paper",
    isVisible,
    isLoading = false,
    error,
    onPlay,
    onPause,
    onResume,
    onStop,
    onSeek,
    currentIndex,
    totalChapters = 0,
    onPreviousChapter,
    onNextChapter,
    partLabel = "Part",
    usingDeviceTtsFallback = false,
    serverAudioUnavailable = false,
    onUseDeviceTts,
    onSwitchBackToNatural,
  }: StoryAudioBarProps) => {
    const theme = READER_THEME_STYLES[readerTheme];
    const store = useTTSStore();
    const { voices, isLoading: isLoadingVoices } = useStoryAudioVoices();
    const [showSpeedPopover, setShowSpeedPopover] = useState(false);
    const [showVoicePopover, setShowVoicePopover] = useState(false);
    const hasChapterNav =
      totalChapters > 1 && onPreviousChapter && onNextChapter;

    const selectedVoice = useMemo(
      () =>
        voices.find((voice) => voice.id === store.selectedNarrationVoiceId) ??
        voices[0] ??
        null,
      [store.selectedNarrationVoiceId, voices],
    );

    const handleVoiceSelect = useCallback(
      (voiceId: string) => {
        store.setSelectedNarrationVoiceId(voiceId);
        setShowVoicePopover(false);
      },
      [store],
    );

    const togglePlayPause = useCallback(() => {
      if (store.isPlaying && !store.isPaused) {
        onPause();
        return;
      }

      if (store.isPaused) {
        void onResume();
        return;
      }

      void onPlay();
    }, [onPause, onPlay, onResume, store.isPaused, store.isPlaying]);

    const handleVolumeToggle = useCallback(() => {
      store.setVolume(store.volume === 0 ? 1 : 0);
    }, [store]);

    const handleSeek = useCallback(
      (value: number | number[]) => {
        const seconds = Array.isArray(value) ? value[0] : value;
        void onSeek(seconds);
      },
      [onSeek],
    );

    const handleSkipBack15 = useCallback(() => {
      const target = Math.max(0, store.elapsedSeconds - 15);
      void onSeek(target);
    }, [onSeek, store.elapsedSeconds]);

    const handleSkipForward15 = useCallback(() => {
      const maxDuration = Math.max(store.estimatedDurationSeconds, 0);
      const target =
        maxDuration > 0
          ? Math.min(maxDuration, store.elapsedSeconds + 15)
          : store.elapsedSeconds + 15;
      void onSeek(target);
    }, [onSeek, store.elapsedSeconds, store.estimatedDurationSeconds]);

    return (
      <div
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl ${theme.headerClass} backdrop-blur-md z-40 transition-transform duration-300 ease-in-out border-t border-current/20 shadow-lg ${
          isVisible ? "translate-y-0" : "translate-y-full pointer-events-none"
        }`}
      >
        <div className="space-y-2.5 px-4 pt-3 pb-4">
          {/* Status line */}
          <div className="flex justify-center items-center gap-2">
            <Headphones className="w-4 h-4 text-complimentary-colour" />
            <span
              className={`text-xs text-inherit ${Magnetik_Medium.className}`}
            >
              {usingDeviceTtsFallback
                ? "Device voice narration (fallback)"
                : "Natural voice narration"}
            </span>
            {isLoading && (
              <Loader2 className="w-3.5 h-3.5 text-inherit animate-spin" />
            )}
          </div>

          {/* Device TTS fallback banner when generated audio isn't available */}
          {(serverAudioUnavailable || (error && !usingDeviceTtsFallback)) && (
            <div className="flex justify-between items-center gap-2 bg-amber-50 px-3 py-2 border border-amber-200 rounded-lg text-amber-900 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">
                  {error ||
                    "Generated narration isn't ready yet - you can use your device's built-in TTS."}
                </span>
              </div>
              {onUseDeviceTts && !usingDeviceTtsFallback && (
                <button
                  type="button"
                  onClick={onUseDeviceTts}
                  className="bg-amber-600 hover:bg-amber-700 px-2.5 py-1 rounded-md font-semibold text-[11px] text-white transition-colors shrink-0"
                >
                  Use Device TTS
                </button>
              )}
            </div>
          )}

          {usingDeviceTtsFallback && onSwitchBackToNatural && (
            <div className="flex justify-center items-center">
              <button
                type="button"
                onClick={onSwitchBackToNatural}
                className="hover:opacity-80 text-[11px] text-complimentary-colour underline"
              >
                Retry natural voice narration
              </button>
            </div>
          )}

          {/* Audio transport: Back 15s · Play/Pause · Forward 15s */}
          <div className="flex justify-center items-center gap-6">
            <Button
              isIconOnly
              variant="light"
              aria-label="Back 15 seconds"
              onPress={handleSkipBack15}
              isDisabled={isLoading || store.elapsedSeconds <= 0}
              className="hover:bg-black/5 w-12 h-12 text-inherit"
            >
              <div className="flex flex-col items-center leading-none">
                <RotateCcw className="w-5 h-5" />
                <span className="mt-0.5 font-semibold text-[9px]">-15s</span>
              </div>
            </Button>

            <Button
              isIconOnly
              size="lg"
              aria-label={
                store.isPlaying && !store.isPaused
                  ? "Pause narration"
                  : "Play narration"
              }
              className={`rounded-full w-14 h-14 ${
                store.isPlaying && !store.isPaused
                  ? "bg-primary-colour text-white shadow-md"
                  : "bg-complimentary-colour text-white shadow-lg shadow-complimentary-colour/25"
              }`}
              onPress={togglePlayPause}
              isDisabled={isLoading}
            >
              {store.isPlaying && !store.isPaused ? (
                <Pause className="fill-current w-6 h-6" />
              ) : (
                <Play className="fill-current ml-0.5 w-6 h-6" />
              )}
            </Button>

            <Button
              isIconOnly
              variant="light"
              aria-label="Forward 15 seconds"
              onPress={handleSkipForward15}
              isDisabled={isLoading || !store.estimatedDurationSeconds}
              className="hover:bg-black/5 w-12 h-12 text-inherit"
            >
              <div className="flex flex-col items-center leading-none">
                <RotateCw className="w-5 h-5" />
                <span className="mt-0.5 font-semibold text-[9px]">+15s</span>
              </div>
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-xs text-inherit w-10 text-right ${Magnetik_Regular.className}`}
            >
              {formatDuration(store.elapsedSeconds)}
            </span>
            <Slider
              size="sm"
              value={store.elapsedSeconds}
              maxValue={Math.max(store.estimatedDurationSeconds, 1)}
              step={1}
              aria-label="Narration progress"
              onChange={handleSeek}
              isDisabled={!store.estimatedDurationSeconds}
              classNames={{
                base: "cursor-pointer",
                track: "bg-light-grey-2 h-1.5 cursor-pointer",
                filler: "bg-complimentary-colour",
                thumb:
                  "w-3 h-3 bg-complimentary-colour shadow-md after:bg-white after:w-1.5 after:h-1.5 transition-all cursor-grab active:cursor-grabbing",
              }}
            />
            <span
              className={`text-xs text-inherit w-10 ${Magnetik_Regular.className}`}
            >
              {formatDuration(store.estimatedDurationSeconds)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <PremiumGate
                feature="playbackSpeedControl"
                hideWhenLocked={false}
              >
                <Popover
                  isOpen={showSpeedPopover}
                  onOpenChange={setShowSpeedPopover}
                  placement="top"
                >
                  <PopoverTrigger>
                    <Button
                      size="sm"
                      variant="light"
                      className={`text-xs text-inherit ${Magnetik_Medium.className}`}
                    >
                      {store.playbackRate}x
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="flex-row gap-1 p-2">
                    {PLAYBACK_RATES.map((rate) => (
                      <Button
                        key={rate}
                        size="sm"
                        variant={
                          rate === store.playbackRate ? "solid" : "ghost"
                        }
                        className={`min-w-0 px-2 h-8 ${rate === store.playbackRate ? "bg-complimentary-colour text-white" : ""}`}
                        onPress={() => {
                          store.setPlaybackRate(rate);
                          setShowSpeedPopover(false);
                        }}
                      >
                        {rate}x
                      </Button>
                    ))}
                  </PopoverContent>
                </Popover>
              </PremiumGate>

              <Popover
                isOpen={showVoicePopover}
                onOpenChange={setShowVoicePopover}
                placement="top"
              >
                <PopoverTrigger>
                  <Button
                    size="sm"
                    variant="light"
                    isDisabled={isLoadingVoices || voices.length === 0}
                    className={`text-xs text-inherit max-w-[5.5rem] truncate ${Magnetik_Medium.className}`}
                    startContent={<Mic className="w-3.5 h-3.5 shrink-0" />}
                  >
                    {selectedVoice?.name ?? "Voice"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="flex flex-col gap-1 p-2 min-w-[10rem]">
                  {voices.map((voice) => (
                    <Button
                      key={voice.id}
                      size="sm"
                      variant={
                        voice.id === store.selectedNarrationVoiceId
                          ? "solid"
                          : "ghost"
                      }
                      className={`justify-start h-9 ${
                        voice.id === store.selectedNarrationVoiceId
                          ? "bg-complimentary-colour text-white"
                          : ""
                      }`}
                      onPress={() => handleVoiceSelect(voice.id)}
                    >
                      {voice.name}
                      <span className="opacity-70 ml-auto text-[10px]">
                        {voice.locale}
                      </span>
                    </Button>
                  ))}
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-1 justify-center items-center gap-1 px-2 min-w-0 text-center">
              {hasChapterNav && currentIndex !== undefined ? (
                <>
                  <button
                    type="button"
                    aria-label={`Previous ${partLabel.toLowerCase()}`}
                    disabled={currentIndex === 0}
                    onClick={onPreviousChapter}
                    className="flex items-center gap-0.5 disabled:opacity-30 px-1.5 py-1 rounded text-[11px] text-inherit hover:text-inherit"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <span
                    className={`text-xs text-inherit truncate ${Magnetik_Regular.className}`}
                  >
                    {partLabel} {currentIndex + 1}/{totalChapters}
                  </span>
                  <button
                    type="button"
                    aria-label={`Next ${partLabel.toLowerCase()}`}
                    disabled={currentIndex >= totalChapters - 1}
                    onClick={onNextChapter}
                    className="flex items-center gap-0.5 disabled:opacity-30 px-1.5 py-1 rounded text-[11px] text-inherit hover:text-inherit"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <span
                  className={`text-xs text-inherit ${Magnetik_Regular.className}`}
                >
                  Listen mode
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <Button
                isIconOnly
                variant="light"
                size="sm"
                onPress={handleVolumeToggle}
                className="text-inherit"
              >
                {store.volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </Button>

              {store.isPlaying || store.isPaused ? (
                <Button
                  size="sm"
                  variant="light"
                  onPress={onStop}
                  className={`text-xs text-inherit ${Magnetik_Medium.className}`}
                >
                  Stop
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

StoryAudioBar.displayName = "StoryAudioBar";
