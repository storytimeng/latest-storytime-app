"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, CheckCircle2, Flag, Mail, Phone, Shield } from "lucide-react";
import { Button } from "@heroui/button";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { useUserStore } from "@/src/stores/useUserStore";
import { ensureValidToken } from "@/src/lib/tokenManager";
import { getApiBaseUrl } from "@/src/lib/apiBase";
import { showToast } from "@/lib/showNotification";

type CategoryOption = {
  id: "content_report" | "youth_safety" | "privacy_data_request" | "account_support";
  label: string;
  hint: string;
};

const CATEGORIES: CategoryOption[] = [
  {
    id: "content_report",
    label: "Report Story or Comment",
    hint: "Plagiarism, harassment, spam, or unmarked 18+ content",
  },
  {
    id: "youth_safety",
    label: "Youth Safety Concern",
    hint: "Under-13 account concern or minor safety protection",
  },
  {
    id: "privacy_data_request",
    label: "Privacy & Personal Data Request",
    hint: "Data access, correction, retention, or deletion inquiry",
  },
  {
    id: "account_support",
    label: "Account or Billing Help",
    hint: "Subscription, payment, login, or technical issue",
  },
];

function SupportFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUserStore();

  const initialType = searchParams.get("type");
  const initialSubject = searchParams.get("subject") || "";
  const targetType = searchParams.get("targetType") as
    | "story"
    | "comment"
    | "account"
    | null;
  const targetId = searchParams.get("targetId") || null;

  const [category, setCategory] = useState<CategoryOption["id"]>(() => {
    if (initialType === "privacy") return "privacy_data_request";
    if (initialType === "youth") return "youth_safety";
    if (initialType === "support") return "account_support";
    return "content_report";
  });
  const [email, setEmail] = useState(user?.email || "");
  const [subject, setSubject] = useState(initialSubject);
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    if (initialSubject) setSubject(initialSubject);
  }, [initialSubject]);

  const { data: supportContact } = useSWR(
    "active-support-contact",
    async () => {
      const res = await fetch(`${getApiBaseUrl()}/support`);
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data ?? json ?? null;
    },
    { revalidateOnFocus: false },
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3) {
      showToast({ type: "error", message: "Please enter a brief subject." });
      return;
    }
    if (details.trim().length < 10) {
      showToast({
        type: "error",
        message: "Please provide at least 10 characters of detail.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await ensureValidToken().catch(() => null);
      const res = await fetch(`${getApiBaseUrl()}/support/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          reporterEmail: email.trim() || undefined,
          category,
          targetType,
          targetId,
          subject: subject.trim(),
          details: details.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Could not submit your request");
      }
      const payload = json?.data ?? json;
      setSubmittedId(payload?.reportId || "submitted");
      showToast({
        type: "success",
        message: "Submitted — our team will review your request.",
      });
    } catch (err: any) {
      showToast({
        type: "error",
        message: err?.message || "Could not submit report",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-accent-shade-1 pb-24">
      <div className="mx-auto max-w-xl px-4 pt-5 space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => router.back()}
            className="p-2 rounded-full hover:bg-black/5 text-primary-colour"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-complimentary-colour" />
            <h1 className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}>
              Support, Safety &amp; Privacy Requests
            </h1>
          </div>
        </div>

        {submittedId ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className={`text-lg text-primary-colour ${Magnetik_Bold.className}`}>
              We&apos;ve received your report
            </h2>
            <p className={`text-xs text-primary-shade-4 leading-relaxed ${Magnetik_Regular.className}`}>
              Thank you for helping keep Storytime safe and welcoming. Our moderation and support team reviews reports promptly.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Button
                variant="bordered"
                onPress={() => {
                  setSubmittedId(null);
                  setDetails("");
                }}
              >
                Submit another
              </Button>
              <Button
                className="bg-primary-colour text-white"
                onPress={() => router.push("/home")}
              >
                Back to Home
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-light-grey-2 bg-white p-5 space-y-4"
          >
            <fieldset className="space-y-2">
              <legend
                className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
              >
                What can we help with?
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATEGORIES.map((opt) => {
                  const active = category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(opt.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? "border-complimentary-colour bg-[#FFF4E6]"
                          : "border-light-grey-2 hover:border-primary-colour/40"
                      }`}
                    >
                      <p
                        className={`text-xs text-primary-colour ${Magnetik_Bold.className}`}
                      >
                        {opt.label}
                      </p>
                      <p
                        className={`text-[11px] text-primary-shade-4 mt-0.5 ${Magnetik_Regular.className}`}
                      >
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="report-email"
                className={`block text-xs text-primary-colour mb-1 ${Magnetik_Medium.className}`}
              >
                Your Email (for follow-up)
              </label>
              <input
                id="report-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full rounded-xl border border-light-grey-2 px-3.5 py-2.5 text-sm text-primary-colour focus:outline-none focus:border-complimentary-colour ${Magnetik_Regular.className}`}
              />
            </div>

            <div>
              <label
                htmlFor="report-subject"
                className={`block text-xs text-primary-colour mb-1 ${Magnetik_Medium.className}`}
              >
                Subject <span className="text-red-600">*</span>
              </label>
              <input
                id="report-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Short summary of the story, comment, or request"
                className={`w-full rounded-xl border border-light-grey-2 px-3.5 py-2.5 text-sm text-primary-colour focus:outline-none focus:border-complimentary-colour ${Magnetik_Regular.className}`}
              />
            </div>

            <div>
              <label
                htmlFor="report-details"
                className={`block text-xs text-primary-colour mb-1 ${Magnetik_Medium.className}`}
              >
                Details <span className="text-red-600">*</span>
              </label>
              <textarea
                id="report-details"
                rows={4}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe what happened or what account/data action you are requesting..."
                className={`w-full rounded-xl border border-light-grey-2 p-3.5 text-sm text-primary-colour focus:outline-none focus:border-complimentary-colour ${Magnetik_Regular.className}`}
              />
            </div>

            <Button
              type="submit"
              isLoading={isSubmitting}
              className={`w-full bg-primary-colour text-white rounded-full py-3 ${Magnetik_Medium.className}`}
            >
              Submit Request
            </Button>
          </form>
        )}

        {/* Direct Contact Fallback */}
        <div className="rounded-2xl border border-light-grey-2 bg-white/80 p-4 space-y-2 text-xs text-primary-shade-4">
          <div className="flex items-center gap-2 text-primary-colour">
            <Shield className="w-4 h-4 text-complimentary-colour" />
            <span className={Magnetik_Bold.className}>Direct Support Contact</span>
          </div>
          {supportContact?.email && (
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" />
              <a
                href={`mailto:${supportContact.email}`}
                className="underline text-primary-colour"
              >
                {supportContact.email}
              </a>
            </p>
          )}
          {supportContact?.phone && (
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5" />
              <span>{supportContact.phone}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-accent-shade-1 p-6" />}>
      <SupportFormInner />
    </Suspense>
  );
}
