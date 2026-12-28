"use client";

import { PushNotificationPrompt } from "./PushNotificationPrompt";
import React, { useEffect, useMemo, useState } from "react";
import { Bell, BellOff, Check, Clock, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@heroui/button";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { useUpdateProfile } from "@/src/hooks/useUpdateProfile";
import { showToast } from "@/lib/showNotification";

interface WorkspaceReminderBarProps {
  kind: "reading" | "writing";
  className?: string;
}

const SCHEDULE_OPTIONS = [
  { id: "daily", label: "Every day" },
  { id: "mon-fri", label: "Weekdays (Mon–Fri)" },
  { id: "sat-sun", label: "Weekends (Sat–Sun)" },
] as const;

function parseTo24Hour(raw?: string | null, fallback = "20:00"): string {
  if (!raw || !raw.trim()) return fallback;
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i);
  if (!match) return fallback;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  h = Math.max(0, Math.min(23, h));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function format12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = parseInt(hStr || "0", 10);
  const m = parseInt(mStr || "0", 10);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function describeSchedule(schedule?: string | null): string {
  if (!schedule || schedule === "daily") return "Daily";
  if (schedule === "mon-fri" || schedule === "weekdays") return "Weekdays";
  if (schedule === "sat-sun" || schedule === "weekends") return "Weekends";
  if (schedule === "off" || schedule === "none") return "Paused";
  return schedule
    .split(",")
    .map((d) => d.trim().slice(0, 3))
    .filter(Boolean)
    .map((d) => d.charAt(0).toUpperCase() + d.slice(1).toLowerCase())
    .join(", ");
}

export const WorkspaceReminderBar: React.FC<WorkspaceReminderBarProps> = ({
  kind,
  className = "",
}) => {
  const isReading = kind === "reading";
  const defaultTime = isReading ? "20:00" : "06:00";

  const { user } = useUserProfile();
  const { updateProfile, isUpdating } = useUpdateProfile();

  const savedTimeRaw = isReading
    ? (user as any)?.timeToRead
    : (user as any)?.timeToWrite;
  const savedScheduleRaw = isReading
    ? (user as any)?.readingReminder
    : ((user as any)?.writingReminder ?? (user as any)?.reminder);

  const hasSavedTime = Boolean(savedTimeRaw && String(savedTimeRaw).trim());
  const isDisabled =
    !savedScheduleRaw || savedScheduleRaw === "off" || savedScheduleRaw === "none";
  const isActive = hasSavedTime && !isDisabled;

  const [isOpen, setIsOpen] = useState(false);
  const [timeInput, setTimeInput] = useState(() =>
    parseTo24Hour(savedTimeRaw, defaultTime),
  );
  const [scheduleInput, setScheduleInput] = useState<string>(() => {
    if (!savedScheduleRaw || isDisabled) return "daily";
    return savedScheduleRaw;
  });
  const [justSavedBadge, setJustSavedBadge] = useState(false);

  useEffect(() => {
    setTimeInput(parseTo24Hour(savedTimeRaw, defaultTime));
    if (savedScheduleRaw && savedScheduleRaw !== "off" && savedScheduleRaw !== "none") {
      setScheduleInput(savedScheduleRaw);
    }
  }, [savedTimeRaw, savedScheduleRaw, defaultTime]);

  const summaryText = useMemo(() => {
    if (!hasSavedTime) {
      return isReading
        ? "Get a gentle nudge to pick up your unfinished chapter."
        : "Set a writing schedule to build a steady habit.";
    }
    const displayTime = format12Hour(parseTo24Hour(savedTimeRaw, defaultTime));
    if (isDisabled) {
      return `Paused (${displayTime})`;
    }
    return `${describeSchedule(savedScheduleRaw)} at ${displayTime}`;
  }, [hasSavedTime, isReading, savedTimeRaw, defaultTime, isDisabled, savedScheduleRaw]);

  const handleSave = async () => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const payload = isReading
      ? {
          timeToRead: timeInput,
          readingReminder: scheduleInput || "daily",
          timezone,
        }
      : {
          timeToWrite: timeInput,
          writingReminder: scheduleInput || "daily",
          reminder: scheduleInput || "daily",
          timezone,
        };

    const ok = await updateProfile(payload as any);
    if (ok) {
      setIsOpen(false);
      setJustSavedBadge(true);
      showToast({
        type: "success",
        message: `${isReading ? "Reading" : "Writing"} reminder set for ${format12Hour(timeInput)}`,
      });
      setTimeout(() => setJustSavedBadge(false), 4000);
    }
  };

  const handleTogglePause = async () => {
    const nextSchedule = isDisabled ? scheduleInput || "daily" : "off";
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const payload = isReading
      ? {
          timeToRead: hasSavedTime ? parseTo24Hour(savedTimeRaw, defaultTime) : timeInput,
          readingReminder: nextSchedule,
          timezone,
        }
      : {
          timeToWrite: hasSavedTime ? parseTo24Hour(savedTimeRaw, defaultTime) : timeInput,
          writingReminder: nextSchedule,
          reminder: nextSchedule,
          timezone,
        };

    const ok = await updateProfile(payload as any);
    if (ok) {
      showToast({
        type: "info",
        message:
          nextSchedule === "off"
            ? `${isReading ? "Reading" : "Writing"} reminder paused`
            : `${isReading ? "Reading" : "Writing"} reminder enabled`,
      });
    }
  };

  const handleDelete = async () => {
    const payload = isReading
      ? { timeToRead: "", readingReminder: "off" }
      : { timeToWrite: "", writingReminder: "off", reminder: "off" };

    const ok = await updateProfile(payload as any);
    if (ok) {
      setIsOpen(false);
      showToast({
        type: "info",
        message: `${isReading ? "Reading" : "Writing"} reminder removed`,
      });
    }
  };

  return (
    <div
      className={`rounded-2xl border border-light-grey-2 bg-white p-3.5 shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              isActive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-complimentary-colour/10 text-complimentary-colour"
            }`}
          >
            {isDisabled ? (
              <BellOff className="w-4 h-4" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p
                className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
              >
                {isReading ? "Reading Reminder" : "Writing Reminder"}
              </p>
              {isActive && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <Check className="w-2.5 h-2.5" />
                  {justSavedBadge ? "Saved" : "Active"}
                </span>
              )}
              {hasSavedTime && isDisabled && (
                <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                  Paused
                </span>
              )}
            </div>
            <p
              className={`text-[11px] text-primary-shade-4 truncate ${Magnetik_Regular.className}`}
            >
              {summaryText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasSavedTime && !isOpen && (
            <button
              type="button"
              onClick={handleTogglePause}
              disabled={isUpdating}
              aria-label={
                isDisabled
                  ? `Enable ${kind} reminder`
                  : `Disable ${kind} reminder`
              }
              className={`rounded-full border border-light-grey-2 px-2.5 py-1.5 text-[11px] text-primary-colour hover:bg-black/5 transition-colors ${Magnetik_Medium.className}`}
            >
              {isDisabled ? "Enable" : "Pause"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-label={
              isOpen
                ? `Close ${kind} reminder editor`
                : hasSavedTime
                  ? `Edit ${kind} reminder`
                  : `Set ${kind} reminder`
            }
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs transition-colors ${Magnetik_Medium.className} ${
              isOpen
                ? "bg-black/5 text-primary-colour"
                : hasSavedTime
                  ? "bg-complimentary-colour/10 text-complimentary-colour hover:bg-complimentary-colour/15"
                  : "bg-primary-colour text-white hover:opacity-90"
            }`}
          >
            {isOpen ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </>
            ) : hasSavedTime ? (
              <>
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>Set time</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-3.5 pt-3.5 border-t border-light-grey-2 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${kind}-reminder-time`}
                className={`block text-[11px] text-primary-shade-4 mb-1 ${Magnetik_Medium.className}`}
              >
                Preferred time
              </label>
              <input
                id={`${kind}-reminder-time`}
                type="time"
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                className={`w-full rounded-xl border border-light-grey-2 bg-[#FFFDF9] px-3 py-2 text-sm text-primary-colour focus:outline-none focus:border-complimentary-colour ${Magnetik_Medium.className}`}
              />
            </div>

            <div>
              <span
                className={`block text-[11px] text-primary-shade-4 mb-1 ${Magnetik_Medium.className}`}
              >
                Frequency
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SCHEDULE_OPTIONS.map((opt) => {
                  const selected = scheduleInput === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setScheduleInput(opt.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] border transition-colors ${Magnetik_Medium.className} ${
                        selected
                          ? "bg-complimentary-colour text-white border-complimentary-colour"
                          : "bg-white text-primary-colour border-light-grey-2 hover:border-complimentary-colour/50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {hasSavedTime ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isUpdating}
                className={`inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 ${Magnetik_Medium.className}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete reminder</span>
              </button>
            ) : (
              <span
                className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}
              >
                Only sent when opted in. Change anytime in Settings.
              </span>
            )}

            <Button
              size="sm"
              isLoading={isUpdating}
              onPress={handleSave}
              className={`bg-primary-colour text-white rounded-full px-4 ${Magnetik_Medium.className}`}
            >
              Save reminder
            </Button>
          </div>
        </div>
      )}
      {isActive && !isOpen && (
        <PushNotificationPrompt className="mt-3" title="Get reminders on this device"
          description="Your reminder appears in Notifications. Enable browser alerts to see it outside Storytime." />
      )}
    </div>
  );
};
