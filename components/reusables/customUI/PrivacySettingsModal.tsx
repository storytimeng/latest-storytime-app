"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ModalHeader, ModalBody } from "@heroui/modal";
import { Switch } from "@heroui/switch";
import { Button } from "@heroui/button";
import {
  Eye,
  Bell,
  Download,
  FileQuestion,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { showToast } from "@/lib/showNotification";

interface PrivacySettingsModalProps {
  onClose?: () => void;
  onOpenDeleteAccount?: () => void;
}

export const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  onClose,
  onOpenDeleteAccount,
}) => {
  const router = useRouter();
  const { user } = useUserProfile();

  const [prefs, setPrefs] = useState({
    publicLeaderboardOptIn: true,
    loginNotificationsEnabled: true,
    pushNotificationsEnabled: true,
  });
  const [loaded, setLoaded] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const token = await ensureValidToken();
        if (!token) return;
        const res = await fetch(`${getApiBaseUrl()}/users/preferences`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = await res.json();
        const data = json?.data ?? json;
        if (mounted && data) {
          setPrefs({
            publicLeaderboardOptIn: data.publicLeaderboardOptIn !== false,
            loginNotificationsEnabled: data.loginNotificationsEnabled !== false,
            pushNotificationsEnabled: data.pushNotificationsEnabled !== false,
          });
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const updatePref = async (
    key: keyof typeof prefs,
    value: boolean,
    label: string,
  ) => {
    const prev = prefs[key];
    setPrefs((p) => ({ ...p, [key]: value }));
    try {
      const token = await ensureValidToken();
      if (!token) throw new Error("Please sign in first");
      const res = await fetch(`${getApiBaseUrl()}/users/preferences`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ [key]: value }),
      });
      if (!res.ok) throw new Error("Could not save setting");
      showToast({
        type: "success",
        message: `${label} ${value ? "enabled" : "disabled"}`,
      });
    } catch (err: any) {
      setPrefs((p) => ({ ...p, [key]: prev }));
      showToast({
        type: "error",
        message: err?.message || "Failed to update privacy setting",
      });
    }
  };

  const handleExportMyData = async () => {
    setExporting(true);
    try {
      const snapshot = {
        exportedAt: new Date().toISOString(),
        platform: "storytime.ng",
        profile: user ?? null,
        privacyPreferences: prefs,
      };
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `storytime-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast({
        type: "success",
        message: "Your account data export has been downloaded.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Could not generate export file.",
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <ModalHeader className="flex flex-col gap-0.5 border-b border-light-grey-2 pb-3">
        <h2 className={`text-lg text-primary-colour ${Magnetik_Bold.className}`}>
          Privacy &amp; Data Controls
        </h2>
        <p className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}>
          Manage public visibility, reminders, youth safety, and your account data
        </p>
      </ModalHeader>

      <ModalBody className="py-4 space-y-5 overflow-y-auto">
        {/* Profile Visibility Explanation */}
        <section className="rounded-2xl border border-light-grey-2 bg-[#FFF9F2] p-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-complimentary-colour" />
            <h3 className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}>
              What others can see
            </h3>
          </div>
          <p className={`text-xs text-primary-shade-4 leading-relaxed ${Magnetik_Regular.className}`}>
            <strong>Public:</strong> Your Pen Name, avatar, bio, and published stories (unless you toggle{" "}
            <em>Go anonymous</em> on a story).
            <br />
            <strong>Always Private:</strong> Your email address, date of birth, saved Library bookmarks, reading history, and unpublished drafts.
          </p>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-grey-2/70">
            <div>
              <p className={`text-xs text-primary-colour ${Magnetik_Medium.className}`}>
                Appear on public leaderboards
              </p>
              <p className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Include your Pen Name on Community Top Readers &amp; Authors boards
              </p>
            </div>
            <Switch
              size="sm"
              color="warning"
              aria-label="Appear on public leaderboards"
              isDisabled={!loaded}
              isSelected={prefs.publicLeaderboardOptIn}
              onValueChange={(val) =>
                updatePref("publicLeaderboardOptIn", val, "Public leaderboard visibility")
              }
            />
          </div>
        </section>

        {/* Notifications & Reminders */}
        <section className="rounded-2xl border border-light-grey-2 bg-white p-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-complimentary-colour" />
            <h3 className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}>
              Alerts &amp; Reminders
            </h3>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className={`text-xs text-primary-colour ${Magnetik_Medium.className}`}>
                Login security alerts
              </p>
              <p className={`text-[11px] text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Notify me when a new sign-in occurs on my account
              </p>
            </div>
            <Switch
              size="sm"
              color="warning"
              aria-label="Login security alerts"
              isDisabled={!loaded}
              isSelected={prefs.loginNotificationsEnabled}
              onValueChange={(val) =>
                updatePref("loginNotificationsEnabled", val, "Login alerts")
              }
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose?.();
                router.push("/library");
              }}
              className={`rounded-full border border-light-grey-2 px-3 py-1.5 text-xs text-primary-colour hover:bg-black/5 ${Magnetik_Medium.className}`}
            >
              Manage Reading Reminder →
            </button>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                router.push("/pen");
              }}
              className={`rounded-full border border-light-grey-2 px-3 py-1.5 text-xs text-primary-colour hover:bg-black/5 ${Magnetik_Medium.className}`}
            >
              Manage Writing Reminder →
            </button>
          </div>
        </section>

        {/* Youth Safety & Content Reporting */}
        <section className="rounded-2xl border border-light-grey-2 bg-white p-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-complimentary-colour" />
            <h3 className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}>
              Age Eligibility &amp; Community Safety
            </h3>
          </div>
          <p className={`text-xs text-primary-shade-4 leading-relaxed ${Magnetik_Regular.className}`}>
            Storytime requires members to be at least <strong>13 years old</strong> (with parent/guardian permission for ages 13–17). Mature themes must carry the <strong>18+</strong> label. You can report inappropriate stories or comments anytime.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose?.();
              router.push("/support?type=report");
            }}
            className={`text-xs text-complimentary-colour underline ${Magnetik_Medium.className}`}
          >
            Report a safety or content concern →
          </button>
        </section>

        {/* Account & Data Requests */}
        <section className="rounded-2xl border border-light-grey-2 bg-white p-3.5 space-y-2.5">
          <h3 className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}>
            Your Data &amp; Account Requests
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="bordered"
              isLoading={exporting}
              onPress={handleExportMyData}
              className="border-light-grey-2 text-primary-colour justify-start"
              startContent={<Download className="w-4 h-4" />}
            >
              Download My Data
            </Button>
            <Button
              size="sm"
              variant="bordered"
              onPress={() => {
                onClose?.();
                router.push("/support?type=privacy&subject=Personal%20Data%20Request");
              }}
              className="border-light-grey-2 text-primary-colour justify-start"
              startContent={<FileQuestion className="w-4 h-4" />}
            >
              Data / Privacy Request
            </Button>
          </div>

          {onOpenDeleteAccount && (
            <div className="pt-2 border-t border-light-grey-2 flex items-center justify-between gap-2">
              <span className={`text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}>
                Permanently close your account (30-day review window)
              </span>
              <button
                type="button"
                onClick={onOpenDeleteAccount}
                className={`inline-flex items-center gap-1 text-xs text-red-600 hover:underline shrink-0 ${Magnetik_Medium.className}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account
              </button>
            </div>
          )}
        </section>
      </ModalBody>
    </>
  );
};
