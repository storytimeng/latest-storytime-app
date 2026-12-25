"use client";

import React, { useState } from "react";
import useSWR from "swr";
import { AlertTriangle, Crown, FileText, Send } from "lucide-react";
import { Button } from "@heroui/button";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { OnlyOnStorytimeAgreementModal } from "@/components/reusables/modals/OnlyOnStorytimeAgreementModal";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { showToast } from "@/lib/showNotification";
import { useOnlineStatus } from "@/src/hooks/useOnlineStatus";

export const ExclusivityDashboardPanel: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [showAgreement, setShowAgreement] = useState(false);
  const [activeReplyFlagId, setActiveReplyFlagId] = useState<string | null>(
    null,
  );
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const { data, mutate } = useSWR<{
    currentVersion: string;
    flags: any[];
  }>(
    isOnline ? "/stories/exclusivity/info" : null,
    async () => {
      const token = await ensureValidToken();
      if (!token) return { currentVersion: "1.0", flags: [] };
      const res = await fetch(`${getApiBaseUrl()}/stories/exclusivity/info`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return { currentVersion: "1.0", flags: [] };
      const json = await res.json();
      return json?.data ?? json ?? { currentVersion: "1.0", flags: [] };
    },
    { revalidateOnFocus: false },
  );

  const flags = Array.isArray(data?.flags) ? data!.flags : [];
  const actionableFlags = flags.filter(
    (f) => f.status === "awaiting_writer" || f.status === "breach_confirmed",
  );

  const handleSubmitResponse = async (flagId: string) => {
    if (!replyText.trim()) return;
    setIsSending(true);
    try {
      const token = await ensureValidToken();
      const res = await fetch(
        `${getApiBaseUrl()}/stories/exclusivity/flags/${flagId}/respond`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ response: replyText.trim() }),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || "Failed to send response");
      }
      showToast({
        type: "success",
        message: "Response submitted to editorial team.",
      });
      setReplyText("");
      setActiveReplyFlagId(null);
      await mutate();
    } catch (error: any) {
      showToast({
        type: "error",
        message: error?.message || "Failed to send response",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Exclusivity Info Card (Checklist A.6) */}
      <div className="rounded-2xl border border-light-grey-2 bg-white p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-complimentary-colour/10 text-complimentary-colour flex items-center justify-center shrink-0 mt-0.5">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}>
              Only on Storytime · Exclusive Publishing
            </p>
            <p
              className={`text-[11px] text-primary-shade-4 leading-snug mt-0.5 ${Magnetik_Regular.className}`}
            >
              Exclusive Premium stories offer Chapter 1 as a free preview and qualify for annual royalties.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAgreement(true)}
          className={`inline-flex items-center gap-1 rounded-full border border-light-grey-2 px-3 py-1.5 text-xs text-primary-colour hover:bg-black/5 shrink-0 ${Magnetik_Medium.className}`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Agreement</span>
        </button>
      </div>

      {/* Actionable Editorial Exclusivity Flags */}
      {actionableFlags.map((flag: any) => (
        <div
          key={flag.id}
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className={`text-xs text-amber-900 ${Magnetik_Bold.className}`}>
                {flag.status === "awaiting_writer"
                  ? `Editorial clarification needed: "${flag.story?.title || "Story"}"`
                  : `Exclusivity review decision: "${flag.story?.title || "Story"}"`}
              </p>
              <p
                className={`text-xs text-amber-800 mt-1 leading-relaxed ${Magnetik_Regular.className}`}
              >
                {flag.editorialFindings || flag.reason}
              </p>
            </div>
          </div>

          {flag.status === "awaiting_writer" && (
            <div>
              {activeReplyFlagId === flag.id ? (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Share proof of authorship or clarify publication status..."
                    className={`w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs text-primary-colour focus:outline-none ${Magnetik_Regular.className}`}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="light"
                      onPress={() => {
                        setActiveReplyFlagId(null);
                        setReplyText("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      isLoading={isSending}
                      onPress={() => handleSubmitResponse(flag.id)}
                      className="bg-primary-colour text-white"
                    >
                      <Send className="w-3.5 h-3.5 mr-1" />
                      Submit response
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="sm"
                  onPress={() => setActiveReplyFlagId(flag.id)}
                  className="bg-amber-700 text-white rounded-full text-xs"
                >
                  Respond to Editorial
                </Button>
              )}
            </div>
          )}
        </div>
      ))}

      <OnlyOnStorytimeAgreementModal
        isOpen={showAgreement}
        onClose={() => setShowAgreement(false)}
        readOnly
      />
    </div>
  );
};
