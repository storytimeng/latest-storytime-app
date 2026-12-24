"use client";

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
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl bg-accent-shade-1/95 backdrop-blur-md z-40 transition-transform duration-300 ease-in-out border-t border-light-grey-2 shadow-lg ${
          isVisible ? "translate-y-0" : "translate-y-full pointer-events-none"
        }`}
      >
        <div className="px-4 pt-3 pb-4 space-y-2.5">
          {/* Status line */}
          <div className="flex items-center justify-center gap-2">
            <Headphones className="w-4 h-4 text-complimentary-colour" />
            <span
              className={`text-xs text-primary-shade-4 ${Magnetik_Medium.className}`}
            >
              {usingDeviceTtsFallback
                ? "Device voice narration (fallback)"
                : "Natural voice narration"}
            </span>
            {isLoading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-shade-4" />
            )}
          </div>

          {/* Device TTS fallback banner when generated audio isn't available */}
          {(serverAudioUnavailable || (error && !usingDeviceTtsFallback)) && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">
                  {error ||
                    "Generated narration isn't ready yet — you can use your device's built-in TTS."}
                </span>
              </div>
              {onUseDeviceTts && !usingDeviceTtsFallback && (
                <button
                  type="button"
                  onClick={onUseDeviceTts}
                  className="shrink-0 rounded-md bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-[11px] font-semibold transition-colors"
                >
                  Use Device TTS
                </button>
              )}
            </div>
          )}

          {usingDeviceTtsFallback && onSwitchBackToNatural && (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={onSwitchBackToNatural}
                className="text-[11px] text-complimentary-colour underline hover:opacity-80"
              >
                Retry natural voice narration
              </button>
            </div>
          )}

          {/* Audio transport: Back 15s · Play/Pause · Forward 15s */}
          <div className="flex items-center justify-center gap-6">
            <Button
              isIconOnly
              variant="light"
              aria-label="Back 15 seconds"
              onPress={handleSkipBack15}
              isDisabled={isLoading || store.elapsedSeconds <= 0}
              className="text-primary-colour hover:bg-black/5 w-12 h-12"
            >
              <div className="flex flex-col items-center leading-none">
                <RotateCcw className="w-5 h-5" />
                <span className="text-[9px] font-semibold mt-0.5">-15s</span>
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
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </Button>

            <Button
              isIconOnly
              variant="light"
              aria-label="Forward 15 seconds"
              onPress={handleSkipForward15}
              isDisabled={isLoading || !store.estimatedDurationSeconds}
              className="text-primary-colour hover:bg-black/5 w-12 h-12"
            >
              <div className="flex flex-col items-center leading-none">
                <RotateCw className="w-5 h-5" />
                <span className="text-[9px] font-semibold mt-0.5">+15s</span>
              </div>
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-xs text-primary-shade-4 w-10 text-right ${Magnetik_Regular.className}`}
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
              className={`text-xs text-primary-shade-4 w-10 ${Magnetik_Regular.className}`}
            >
              {formatDuration(store.estimatedDurationSeconds)}
            </span>
          </div>

          <div className="flex items-center justify-between">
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
                      className={`text-xs text-primary-shade-4 ${Magnetik_Medium.className}`}
                    >
                      {store.playbackRate}x
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="p-2 flex-row gap-1">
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
                    className={`text-xs text-primary-shade-4 max-w-[5.5rem] truncate ${Magnetik_Medium.className}`}
                    startContent={<Mic className="w-3.5 h-3.5 shrink-0" />}
                  >
                    {selectedVoice?.name ?? "Voice"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-2 flex flex-col gap-1 min-w-[10rem]">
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
                      <span className="ml-auto text-[10px] opacity-70">
                        {voice.locale}
                      </span>
                    </Button>
                  ))}
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex-1 text-center px-2 flex items-center justify-center gap-1 min-w-0">
              {hasChapterNav && currentIndex !== undefined ? (
                <>
                  <button
                    type="button"
                    aria-label={`Previous ${partLabel.toLowerCase()}`}
                    disabled={currentIndex === 0}
                    onClick={onPreviousChapter}
                    className="flex items-center gap-0.5 px-1.5 py-1 rounded text-[11px] text-primary-shade-4 hover:text-primary-colour disabled:opacity-30"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <span
                    className={`text-xs text-primary-shade-4 truncate ${Magnetik_Regular.className}`}
                  >
                    {partLabel} {currentIndex + 1}/{totalChapters}
                  </span>
                  <button
                    type="button"
                    aria-label={`Next ${partLabel.toLowerCase()}`}
                    disabled={currentIndex >= totalChapters - 1}
                    onClick={onNextChapter}
                    className="flex items-center gap-0.5 px-1.5 py-1 rounded text-[11px] text-primary-shade-4 hover:text-primary-colour disabled:opacity-30"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <span
                  className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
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
                className="text-primary-shade-4"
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
                  className={`text-xs text-primary-shade-4 ${Magnetik_Medium.className}`}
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
