"use client";

import { useState, useEffect } from "react";
import { Link } from "@/components/AppLink";
import { useRouter, useSearchParams } from "next/navigation";
import { FormField, PasswordField } from "@/components/reusables/form";
import { Button } from "@/components/ui/button";
import { z } from "zod";
import { showToast } from "@/lib/showNotification";
import { useRegister } from "@/src/hooks/useAuth";
import { Check, X } from "lucide-react";
import { useLoadingStore } from "@/src/stores/useLoadingStore";
import { Select, SelectItem } from "@heroui/select";

interface SignupFormData {
  firstName: string;
  lastName: string;
  email: string;
  birthYear: string;
  birthMonth: string;
  birthDay: string;
  password: string;
  agreeToTerms: boolean;
}

interface PasswordRequirement {
  id: string;
  text: string;
  isValid: boolean;
}

// Zod schema for signup validation
const signupSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z
    .string()
    .min(1, "Email address is required")
    .email("Please enter a valid email address"),
  birthYear: z.string().min(1, "Birth year is required"),
  birthMonth: z.string().min(1, "Birth month is required"),
  birthDay: z.string().min(1, "Birth day is required"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/\d/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one symbol"),
  agreeToTerms: z.boolean().refine((val) => val === true, {
    message: "You must agree to the terms and conditions",
  }),
});

interface SignupViewProps {
  onSuccess?: () => void;
  onSwitchView?: (view: string) => void;
}

export default function SignupView({
  onSuccess,
  onSwitchView,
}: SignupViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refFromUrl = searchParams.get("ref")?.trim() || "";
  const [referralCode, setReferralCode] = useState(refFromUrl);

  useEffect(() => {
    if (refFromUrl) {
      sessionStorage.setItem("storytime_referral_code", refFromUrl);
      setReferralCode(refFromUrl);
      return;
    }

    const storedRef = sessionStorage.getItem("storytime_referral_code")?.trim();
    if (storedRef) {
      setReferralCode(storedRef);
    }
  }, [refFromUrl]);
  const { show: showLoading, hide: hideLoading } = useLoadingStore();
  // firstErrorRef removed (not used)
  const [formData, setFormData] = useState<SignupFormData>({
    firstName: "",
    lastName: "",
    email: "",
    birthYear: "",
    birthMonth: "",
    birthDay: "",
    password: "",
    agreeToTerms: false,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof SignupFormData, string>>
  >({});
  const [showPasswordRequirements, setShowPasswordRequirements] =
    useState(false);

  useEffect(() => {
    router.prefetch("/auth/otp");
    router.prefetch("/home");
  }, [router]);
  const [passwordRequirements, setPasswordRequirements] = useState<
    PasswordRequirement[]
  >([
    { id: "uppercase", text: "At least one uppercase letter", isValid: false },
    { id: "lowercase", text: "At least one lowercase letter", isValid: false },
    { id: "length", text: "At least 8 characters", isValid: false },
    { id: "number", text: "At least one number", isValid: false },
    { id: "symbol", text: "At least one symbol", isValid: false },
  ]);

  // Generate years (minimum age 13 per Terms of Service, up to 100 years ago)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 88 }, (_, i) => currentYear - 13 - i);

  // Generate months
  const months = [
    { value: "01", label: "January" },
    { value: "02", label: "February" },
    { value: "03", label: "March" },
    { value: "04", label: "April" },
    { value: "05", label: "May" },
    { value: "06", label: "June" },
    { value: "07", label: "July" },
    { value: "08", label: "August" },
    { value: "09", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  // Generate days
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const validatePasswordRequirements = (password: string) => {
    const requirements = [
      {
        id: "uppercase",
        text: "At least one uppercase letter",
        isValid: /[A-Z]/.test(password),
      },
      {
        id: "lowercase",
        text: "At least one lowercase letter",
        isValid: /[a-z]/.test(password),
      },
      {
        id: "length",
        text: "At least 8 characters",
        isValid: password.length >= 8,
      },
      {
        id: "number",
        text: "At least one number",
        isValid: /\d/.test(password),
      },
      {
        id: "symbol",
        text: "At least one symbol",
        isValid: /[^A-Za-z0-9]/.test(password),
      },
    ];
    setPasswordRequirements(requirements);
  };

  const handleInputChange = (
    field: keyof SignupFormData,
    value: string | boolean,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Special handling for password field
    if (field === "password" && typeof value === "string") {
      validatePasswordRequirements(value);
      if (value) {
        setShowPasswordRequirements(true);
      } else {
        setShowPasswordRequirements(false);
      }
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    try {
      signupSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Partial<Record<keyof SignupFormData, string>> = {};
        error.issues.forEach((err) => {
          const fieldName = String(err.path[0]) as keyof SignupFormData;
          // Preserve the first validation error per field (e.g. "Password is required")
          if (fieldName && !newErrors[fieldName]) {
            newErrors[fieldName] = err.message;
          }
        });
        setErrors(newErrors);

        // Show toast notification
        showToast({
          type: "error",
          message: "Please fix the errors below",
          duration: 3000,
        });

        // Auto scroll to first error
        setTimeout(() => {
          const firstErrorElement = document.querySelector(
            '[data-error="true"]',
          ) as HTMLElement;
          if (firstErrorElement) {
            firstErrorElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }
        }, 100);
      }
      return false;
    }
  };

  const { trigger: registerTrigger } = useRegister();

  const handleSubmit = async () => {
    showLoading("Creating your account...");

    try {
      const body = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        dateOfBirth: `${formData.birthYear}-${formData.birthMonth}-${formData.birthDay}`,
        password: formData.password,
        agreement: formData.agreeToTerms,
        ...(referralCode.trim() ? { referralCode: referralCode.trim() } : {}),
      };

      await registerTrigger(body);

      sessionStorage.removeItem("storytime_referral_code");

      showToast({
        type: "success",
        message: "Account created - check your email",
        duration: 3000,
      });
      if (onSuccess) {
        onSuccess();
      }
      router.push(
        `/auth/otp?email=${encodeURIComponent(formData.email)}&type=signup`,
      );
    } catch (err: any) {
      console.error("Signup error:", err);
      showToast({
        type: "error",
        message: err?.message || "Signup failed",
        duration: 3000,
      });
      setErrors({ email: "Email already exists or signup failed" });
    } finally {
      hideLoading();
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="space-y-2 mb-8 text-center">
        <h1 className="body-text-big-bold-auto text-primary-colour">
          Welcome to Storytime!
        </h1>
        <p className="text-primary-shade-4 text-xs sm:text-sm leading-relaxed">
          Discover, read and share stories. Whether you&apos;re here to read or
          write, there&apos;s a place for you.
        </p>
      </div>

      {/* Form */}
      <form className="space-y-4">
        {/* First Name and Last Name */}
        <div className="gap-4 grid grid-cols-2">
          <div data-error={!!errors.firstName}>
            <FormField
              label="First Name"
              type="text"
              id="firstName"
              name="given-name"
              autoComplete="given-name"
              size="lg"
              value={formData.firstName}
              onValueChange={(value: string) =>
                handleInputChange("firstName", value)
              }
              errorMessage={errors.firstName || ""}
              isInvalid={!!errors.firstName}
              placeholder="First name"
              isRequired={true}
            />
          </div>
          <div data-error={!!errors.lastName}>
            <FormField
              label="Last Name"
              type="text"
              id="lastName"
              name="family-name"
              autoComplete="family-name"
              size="lg"
              value={formData.lastName}
              onValueChange={(value: string) =>
                handleInputChange("lastName", value)
              }
              errorMessage={errors.lastName || ""}
              isInvalid={!!errors.lastName}
              placeholder="Last name"
              isRequired={true}
            />
          </div>
        </div>

        {/* Email Address */}
        <div data-error={!!errors.email} className="pt-2">
          <FormField
            label="Email Address"
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            size="lg"
            value={formData.email}
            onValueChange={(value: string) => handleInputChange("email", value)}
            errorMessage={errors.email || ""}
            isInvalid={!!errors.email}
            placeholder="Email address"
            isRequired={true}
          />
        </div>

        {/* Password */}
        <div data-error={!!errors.password} className="pb-2">
          <PasswordField
            PasswordText="Password"
            placeholderText="Password"
            passwordError={errors.password || ""}
            value={formData.password}
            name="new-password"
            autoComplete="new-password"
            handlePasswordChange={(value: string) =>
              handleInputChange("password", value)
            }
            showForgotPassword={false}
            isRequired={true}
          />

          {/* Password Requirements - always visible upfront before errors (Checklist B.10) */}
          <div
            aria-label="Password requirements"
            className="space-y-1.5 bg-black/[0.02] mt-3 p-3 border border-light-grey-2 rounded-xl"
          >
            <p className="font-semibold text-[11px] text-primary-colour">
              Password must include:
            </p>
            {passwordRequirements.map((req) => (
              <div key={req.id} className="flex items-center gap-2">
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center ${
                    req.isValid
                      ? "bg-emerald-600"
                      : "border border-primary-shade-3"
                  }`}
                >
                  {req.isValid ? (
                    <Check className="w-3 h-3 text-white" />
                  ) : (
                    <span className="bg-primary-shade-3 rounded-full w-1.5 h-1.5" />
                  )}
                </div>
                <span
                  className={`text-xs ${
                    req.isValid
                      ? "text-emerald-700 font-medium"
                      : "text-primary-shade-4"
                  }`}
                >
                  {req.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Date of Birth - grouped with explicit labels & birthday explanation (Checklist B.10) */}
        <fieldset className="space-y-2">
          <legend className="block body-text-small-medium-auto text-primary-colour text-sm">
            Date of Birth <span className="text-red">*</span>
          </legend>
          <p className="text-primary-shade-4 text-xs">
            Requested for birthday celebrations and age eligibility (13+) -
            never displayed publicly.
          </p>
          <div className="gap-3 grid grid-cols-3">
            {/* Day */}
            <div data-error={!!errors.birthDay}>
              <Select
                label="Day"
                aria-label="Birth day"
                placeholder="DD"
                selectedKeys={formData.birthDay ? [formData.birthDay] : []}
                onSelectionChange={(keys: unknown) => {
                  const selectedKey = Array.from(
                    keys as Set<string>,
                  )[0] as string;
                  handleInputChange("birthDay", selectedKey || "");
                }}
                isInvalid={!!errors.birthDay}
                errorMessage={errors.birthDay}
                size="md"
              >
                {days.map((day) => (
                  <SelectItem key={day.toString().padStart(2, "0")}>
                    {day.toString().padStart(2, "0")}
                  </SelectItem>
                ))}
              </Select>
            </div>

            {/* Month */}
            <div data-error={!!errors.birthMonth}>
              <Select
                label="Month"
                aria-label="Birth month"
                placeholder="Month"
                selectedKeys={formData.birthMonth ? [formData.birthMonth] : []}
                onSelectionChange={(keys: unknown) => {
                  const selectedKey = Array.from(
                    keys as Set<string>,
                  )[0] as string;
                  handleInputChange("birthMonth", selectedKey || "");
                }}
                isInvalid={!!errors.birthMonth}
                errorMessage={errors.birthMonth}
                size="md"
              >
                {months.map((month) => (
                  <SelectItem key={month.value}>{month.label}</SelectItem>
                ))}
              </Select>
            </div>

            {/* Year */}
            <div data-error={!!errors.birthYear}>
              <Select
                label="Year"
                aria-label="Birth year"
                placeholder="YYYY"
                selectedKeys={formData.birthYear ? [formData.birthYear] : []}
                onSelectionChange={(keys: unknown) => {
                  const selectedKey = Array.from(
                    keys as Set<string>,
                  )[0] as string;
                  handleInputChange("birthYear", selectedKey || "");
                }}
                isInvalid={!!errors.birthYear}
                errorMessage={errors.birthYear}
                size="md"
              >
                {years.map((y) => (
                  <SelectItem key={y.toString()}>{y.toString()}</SelectItem>
                ))}
              </Select>
            </div>
          </div>
        </fieldset>

        {/* Terms Agreement */}
        <div
          className="flex items-start space-x-3 pt-2"
          data-error={!!errors.agreeToTerms}
        >
          <input
            type="checkbox"
            id="agreeToTerms"
            checked={formData.agreeToTerms}
            onChange={(e) =>
              handleInputChange("agreeToTerms", e.target.checked)
            }
            className="mt-1 border-light-grey-2 rounded focus:ring-2 focus:ring-primary-colour w-4 h-4 text-primary-colour"
          />
          <label
            htmlFor="agreeToTerms"
            className="body-text-small-regular text-grey-2"
          >
            Yes, I understand and agree to the Storytime, including the{" "}
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary-colour hover:underline"
            >
              User Agreement
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary-colour hover:underline"
            >
              Privacy Policy
            </Link>
          </label>
          {errors.agreeToTerms && (
            <div className="flex items-center gap-1 mt-1">
              <X className="flex-shrink-0 w-4 h-4 text-red" />
              <span className="text-red text-xs">{errors.agreeToTerms}</span>
            </div>
          )}
        </div>

        {/* Create Account Button */}
        <Button
          variant="large"
          onPress={() => {
            const isValid = validateForm();
            if (isValid) {
              handleSubmit();
            }
          }}
          type="button"
        >
          Create an Account
        </Button>
      </form>

      <div className="hidden items-center my-6">
        <div className="flex-1 border-light-grey-1 border-t"></div>
        <div className="px-4 body-text-small-auto-regular body-text-small-regular text-[#708090]">
          or
        </div>
        <div className="flex-1 border-light-grey-1 border-t"></div>
      </div>

      <div className="hidden space-y-3">
        <Button
          variant="google"
          startContent={<div className="bg-grey-1 rounded w-5 h-5"></div>}
          className="hidden"
        >
          Continue with Google
        </Button>
      </div>

      {/* Login Link */}
      <div className="mt-6 text-center">
        <p className="body-text-small-regular text-primary-shade-4">
          Already have an account?{" "}
          {onSwitchView ? (
            <button
              type="button"
              onClick={() => onSwitchView("login")}
              className="font-semibold text-primary-colour hover:underline"
            >
              Log in.
            </button>
          ) : (
            <Link
              href="/auth/login"
              className="font-semibold text-primary-colour hover:underline"
            >
              Log in.
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}
