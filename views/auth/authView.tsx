"use client";

import React from "react";
import { Link } from "@/components/AppLink";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { ONBOARDING_CONFIG } from "@/config/onboarding";

import Image from "next/image";

export default function AuthView() {
  return (
    <div className="w-full max-w-md mx-auto">
      <h1 className="mb-2 text-center text-primary-colour body-text-big-bold-auto">
        Welcome to Storytime!
      </h1>
      <p className="mb-6 text-center text-sm text-primary-shade-4 leading-relaxed">
        Discover, read and share stories. Whether you&apos;re here to read or
        write, there&apos;s a place for you.
      </p>

      <div>
        <div
          className={`w-full flex justify-center mb-6 h-[${ONBOARDING_CONFIG.layout.imageHeight}px]`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key="auth-divider"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{
                duration: ONBOARDING_CONFIG.animation.duration,
                ease: ONBOARDING_CONFIG.animation.easing,
              }}
              className="flex items-center justify-center"
            >
              <Image
                src={"/images/onboarding1.png"}
                alt="Auth Divider"
                width={260}
                height={260}
                className="object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-2.5">
          <Link href="/auth/signup">
            <Button variant="large">Create an Account</Button>
          </Link>
          <Link href="/auth/login">
            <Button variant="skip">Log In</Button>
          </Link>
        </div>
        <p className="text-center text-xs text-primary-shade-4 pt-1">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-primary-colour hover:underline"
          >
            Log in.
          </Link>
        </p>

        {/* Divider */}
        <div className="hidden items-center my-4">
          <div className="flex-1 border-t border-light-grey-1"></div>
          <div className="px-4 body-text-small-regular text-[#708090] body-text-small-auto-regular">
            or
          </div>
          <div className="flex-1 border-t border-light-grey-1"></div>
        </div>

        <Button
          variant="google"
          startContent={<div className="w-5 h-5 rounded bg-grey-1"></div>}
          className="hidden"
        >
          Continue with Google
        </Button>
      </div>

      {/* Terms */}
      <div className="mt-4 text-center">
        <p className="body-text-small-regular text-grey-2">
          By continuing, you agree to our{" "}
          <Link
            href="/terms"
            className="font-bold text-primary-colour hover:underline"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="font-bold text-primary-colour hover:underline"
          >
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
