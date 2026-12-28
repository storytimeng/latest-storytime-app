"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { X, ArrowLeft, LogIn, UserPlus } from "lucide-react";
import { previewAfterDismiss } from "@/src/lib/guestPreview";
import { useAuthModalStore } from "@/src/stores/useAuthModalStore";
import LoginView from "@/views/auth/loginView";
import SignupView from "@/views/auth/signupView";
import ForgotPasswordView from "@/views/auth/forgotPasswordView";
import { Magnetik_Bold, Magnetik_Medium, Magnetik_Regular } from "@/lib/font";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const AuthModal = () => {
  const router = useRouter();
  const { isOpen, view, closeModal, continueSignup, setView, consumeRedirect } =
    useAuthModalStore();
  const [dragY, setDragY] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Focus trap, background inertness, Escape key, and return-focus on close
  useEffect(() => {
    if (!isOpen) {
      setDragY(0);
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Make sibling top-level containers inert while modal is open
    const modalRoot = dialogRef.current?.closest("[data-auth-modal]");
    const inertApplied: HTMLElement[] = [];
    if (modalRoot && modalRoot.parentElement) {
      Array.from(modalRoot.parentElement.children).forEach((child) => {
        if (
          child !== modalRoot &&
          child instanceof HTMLElement &&
          !child.hasAttribute("inert")
        ) {
          child.setAttribute("inert", "");
          child.setAttribute("aria-hidden", "true");
          inertApplied.push(child);
        }
      });
    }

    // Move focus inside dialog
    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      inertApplied.forEach((el) => {
        el.removeAttribute("inert");
        el.removeAttribute("aria-hidden");
      });
      if (
        previousFocusRef.current &&
        document.body.contains(previousFocusRef.current)
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, closeModal]);

  // Re-focus first interactive element when switching sub-views inside the modal
  useEffect(() => {
    if (!isOpen || !dialogRef.current) return;
    const focusables = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusables.length > 0) {
      focusables[0].focus();
    }
  }, [view, isOpen]);

  if (!isOpen) return null;

  const keepBrowsing = () => {
    const preview = previewAfterDismiss(
      useAuthModalStore.getState().redirectTo,
      window.location.href,
    );
    closeModal();
    if (preview) router.push(preview);
  };

  const handleSuccess = () => {
    const target = consumeRedirect();
    closeModal();
    if (target) {
      router.push(target);
    }
  };

  const handleSwitchView = (newView: string) => {
    setView(newView as any);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const delta = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
    if (delta > 0) {
      setDragY(Math.min(delta, 180));
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 85) {
      setDragY(0);
      closeModal();
    } else {
      setDragY(0);
    }
    touchStartYRef.current = null;
  };

  const dialogTitle =
    view === "login"
      ? "Log in to Storytime"
      : view === "signup"
        ? "Create a Storytime account"
        : view === "forgot-password"
          ? "Reset your password"
          : "Welcome to Storytime";

  const renderChoiceView = () => (
    <div className="space-y-5 pt-2">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 mx-auto">
          <Image
            src="/images/storytime-fallback.png"
            alt="Storytime"
            width={56}
            height={56}
            className="w-14 h-14 object-contain"
          />
        </div>
        <h2
          id="auth-modal-heading"
          className={`text-xl text-primary-colour ${Magnetik_Bold.className}`}
        >
          Welcome to Storytime!
        </h2>
        <p
          className={`text-xs text-primary-shade-4 leading-relaxed ${Magnetik_Regular.className}`}
        >
          Discover, read and share stories. Whether you&apos;re here to read or
          write, there&apos;s a place for you.
        </p>
      </div>

      <div className="space-y-3 pt-1">
        <button
          type="button"
          onClick={() => handleSwitchView("signup")}
          className={`w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-complimentary-colour text-white text-sm hover:opacity-95 transition-opacity ${Magnetik_Medium.className}`}
        >
          <UserPlus className="w-4 h-4" />
          Create an Account
        </button>

        <button
          type="button"
          onClick={() => handleSwitchView("login")}
          className={`w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-primary-colour text-white text-sm hover:opacity-95 transition-opacity ${Magnetik_Medium.className}`}
        >
          <LogIn className="w-4 h-4" />
          Log In
        </button>
      </div>

      <p
        className={`text-center text-xs text-primary-shade-4 ${Magnetik_Regular.className}`}
      >
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => handleSwitchView("login")}
          className={`text-primary-colour underline ${Magnetik_Medium.className}`}
        >
          Log in.
        </button>
      </p>

      <button
        type="button"
        onClick={keepBrowsing}
        className={`w-full text-center text-xs text-primary-shade-3 hover:text-primary-colour pt-1 ${Magnetik_Regular.className}`}
      >
        Maybe later, keep browsing
      </button>
    </div>
  );

  const renderView = () => {
    switch (view) {
      case "choice":
        return renderChoiceView();
      case "login":
        return (
          <LoginView
            onSuccess={handleSuccess}
            onSwitchView={handleSwitchView}
          />
        );
      case "signup":
        return (
          <SignupView
            onSuccess={continueSignup}
            onSwitchView={handleSwitchView}
          />
        );
      case "forgot-password":
        return (
          <ForgotPasswordView
            onSuccess={() => handleSwitchView("login")}
            onBack={() => handleSwitchView("login")}
          />
        );
      default:
        return renderChoiceView();
    }
  };

  return (
    <div
      data-auth-modal
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <button
        type="button"
        aria-label="Dismiss sign-in"
        tabIndex={-1}
        className="absolute inset-0"
        onClick={closeModal}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={dialogTitle}
        tabIndex={-1}
        data-auth-allow
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragY > 0
            ? { transform: `translateY(${dragY}px)`, transition: "none" }
            : undefined
        }
        className="relative bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto no-scrollbar focus:outline-none"
      >
        {/* Swipe handle + top bar */}
        <div className="flex items-center justify-between mb-2">
          {view !== "choice" ? (
            <button
              type="button"
              onClick={() => setView("choice")}
              className="p-2 rounded-full text-primary-shade-4 hover:text-primary-colour hover:bg-accent-shade-1 transition-colors"
              aria-label="Back to sign in options"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-8" />
          )}

          <div className="w-10 h-1 rounded-full bg-light-grey-2" />

          <button
            type="button"
            onClick={closeModal}
            className="p-2 rounded-full text-primary-shade-4 hover:text-primary-colour hover:bg-accent-shade-1 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {renderView()}
      </div>
    </div>
  );
};
