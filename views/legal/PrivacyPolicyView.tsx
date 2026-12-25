"use client";

import React from "react";
import useSWR from "swr";
import { Skeleton } from "@heroui/skeleton";
import { PageHeader } from "@/components/reusables/customUI";
import { Magnetik_Bold, Magnetik_Regular } from "@/lib/font";
import { isHtmlContent, sanitizeRichHtml } from "@/lib/sanitizeRichHtml";
import { termsAndPolicyControllerGetPrivacyPolicy } from "@/src/client";
import { APP_CONFIG } from "@/config/app";

const PrivacyPolicyView = () => {
  const fetchPrivacy = async () => {
    const response = (await termsAndPolicyControllerGetPrivacyPolicy()) as any;
    return response?.data?.data || response?.data;
  };

  const { data, isLoading, error } = useSWR(
    "privacy-policy-page",
    fetchPrivacy,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60 * 60 * 1000,
    },
  );

  const content = typeof data === "string" ? data : data?.content || "";

  const title = data?.title || "Privacy Policy";
  const updatedAt = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-accent-shade-1">
      <div className="px-4 pt-4 pb-6">
        <PageHeader
          title="Privacy Policy"
          backLink="/"
          titleClassName="text-lg font-medium text-primary-colour"
          backButtonClassName="text-primary-colour"
          showBackButton={true}
        />
      </div>

      <div className="px-5 pb-12 max-w-3xl mx-auto">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-5/6 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-4/5 rounded-lg" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p
              className={`text-primary-colour/60 ${Magnetik_Regular.className}`}
            >
              Could not load the privacy policy.
            </p>
            <p
              className={`text-xs mt-2 text-primary-colour/40 ${Magnetik_Regular.className}`}
            >
              Please check your connection and try again.
            </p>
          </div>
        ) : !content ? (
          <div className="text-center py-12">
            <p
              className={`text-primary-colour/40 ${Magnetik_Regular.className}`}
            >
              No privacy policy available at this time.
            </p>
          </div>
        ) : (
          <article>
            <header className="mb-6">
              <h1
                className={`text-2xl font-bold text-primary-colour mb-2 ${Magnetik_Bold.className}`}
              >
                {title}
              </h1>
              {updatedAt && (
                <p
                  className={`text-xs text-primary-colour/40 ${Magnetik_Regular.className}`}
                >
                  Last updated: {updatedAt}
                </p>
              )}
            </header>

            <div
              className={`text-sm text-primary-colour/80 leading-relaxed ${Magnetik_Regular.className}`}
            >
              {isHtmlContent(content) ? (
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(content),
                  }}
                />
              ) : (
                <div className="whitespace-pre-wrap">{content}</div>
              )}
            </div>

            <footer className="mt-10 pt-6 border-t border-primary-colour/10 space-y-6">
              {/* Web Platform, Youth Safety & Data Rights Disclosure (Checklist B.11) */}
              <section className="rounded-2xl border border-light-grey-2 bg-white p-5 space-y-3 text-xs text-primary-colour/80 leading-relaxed">
                <h2 className={`text-base text-primary-colour ${Magnetik_Bold.className}`}>
                  Web &amp; Mobile Platform Privacy Notice
                </h2>
                <p>
                  <strong>Platform Coverage:</strong> This Privacy Policy applies equally to the{" "}
                  <strong>Storytime web platform (storytime.ng)</strong>, progressive web features, and the Storytime Android mobile application. On the web, we use essential authentication cookies/tokens and local browser storage (<code>localStorage</code> and <code>IndexedDB</code>) to save your reading appearance preferences, reading progress, and optional offline chapter downloads.
                </p>
                <p>
                  <strong>Age Requirements &amp; Youth Safety:</strong> Storytime is open to readers and writers aged <strong>13 and older</strong>. Members between ages <strong>13 and 17</strong> must have permission from a parent or legal guardian. Your date of birth is collected strictly for age eligibility and optional birthday greetings and is never shown publicly. Stories containing mature themes must be marked <strong>18+</strong>, and community members can report inappropriate content directly from any story, comment, or via{" "}
                  <a href="/support?type=report" className="underline font-semibold text-primary-colour">
                    /support
                  </a>
                  .
                </p>
                <p>
                  <strong>Your Privacy Controls &amp; Account Deletion:</strong> Signed-in users can control public leaderboard visibility, manage notifications and reminders, download a copy of their account data, submit privacy inquiries, or request permanent 30-day account deletion at any time under{" "}
                  <a href="/settings" className="underline font-semibold text-primary-colour">
                    Settings → Privacy &amp; Data
                  </a>
                  .
                </p>
              </section>

              <p
                className={`text-xs text-primary-colour/40 text-center ${Magnetik_Regular.className}`}
              >
                {APP_CONFIG.name} © {new Date().getFullYear()}
              </p>
            </footer>
          </article>
        )}
      </div>
    </div>
  );
};

export default PrivacyPolicyView;
