/**
 * Modern authentication hooks using HeyAPI SDK
 * Provides type-safe wrappers around authentication endpoints
 */

import { useCallback } from "react";
import useSWRMutation from "swr/mutation";
import { useSWRConfig } from "swr";
import Cookies from "js-cookie";

import {
  authControllerLogin,
  authControllerRegister,
  authControllerVerifyEmail,
  authControllerResendOtp,
  authControllerForgotPassword,
  authControllerResetPassword,
  authControllerLogout,
} from "../client/sdk.gen";
import { getApiBaseUrl } from "../lib/apiBase";
import {
  setAuthToken,
  setRememberMePreference,
  useAuthStore,
} from "../stores/useAuthStore";
import { useUserStore } from "../stores/useUserStore";
import { useAuthModalStore } from "../stores/useAuthModalStore";
import type {
  LoginDto,
  AuthResponseDto,
  RegisterDto,
  RegisterResponseDto,
  VerifyEmailDto,
  AuthControllerVerifyEmailResponse,
  ResendOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from "../client/types.gen";

/** Unwrap access token from login/verify responses (handles TransformInterceptor nesting). */
function extractAccessToken(responseData: unknown): string | undefined {
  if (!responseData || typeof responseData !== "object") {
    return undefined;
  }

  const data = responseData as Record<string, unknown>;
  const nested =
    data.data && typeof data.data === "object"
      ? (data.data as Record<string, unknown>)
      : undefined;

  const token =
    data.access_token ??
    data.accessToken ??
    nested?.access_token ??
    nested?.accessToken;

  return typeof token === "string" ? token : undefined;
}

/**
 * Generic auth mutation helper
 * Handles common patterns: error handling, type safety, and response unwrapping
 *
 * HeyAPI returns: { data?: T, error?: unknown, response: Response }
 */
function useAuthMutation<TRequest, TResponse>(
  mutationFn: (
    body: TRequest,
  ) => Promise<{ data?: TResponse; error?: unknown; response: Response }>,
  options?: {
    onSuccess?: (data: TResponse) => void | Promise<void>;
  },
) {
  const mutation = useSWRMutation(
    // Use a unique key per mutation to avoid conflicts
    `auth-mutation-${mutationFn.name}`,
    async (_key: string, { arg }: { arg: TRequest }) => {
      const response = await mutationFn(arg);

      if (response.error) {
        throw response.error;
      }

      if (!response.data) {
        throw new Error("No data returned from mutation");
      }

      if (options?.onSuccess) {
        await options.onSuccess(response.data);
      }

      return response.data;
    },
    {
      throwOnError: true,
    },
  );

  return {
    trigger: mutation.trigger,
    isMutating: mutation.isMutating,
    error: mutation.error,
    data: mutation.data,
  };
}

/**
 * Login hook
 * Authenticates user with email/pen name and password
 * Optionally persists session with "remember me" functionality
 */
export function useLogin() {
  const { mutate } = useSWRConfig();

  return useAuthMutation<LoginDto & { remember?: boolean }, AuthResponseDto>(
    async (credentials) => {
      const { remember, ...body } = credentials;
      const response = await authControllerLogin({ body });

      // Handle token persistence
      const responseData = response.data as Record<string, unknown> | undefined;
      const nested =
        responseData?.data && typeof responseData.data === "object"
          ? (responseData.data as Record<string, unknown>)
          : undefined;
      const accessToken = extractAccessToken(responseData);
      const refreshToken =
        (responseData?.refreshToken as string | undefined) ??
        (nested?.refreshToken as string | undefined);

      if (accessToken) {
        setRememberMePreference(Boolean(remember));
        setAuthToken(accessToken, refreshToken);
      } else {
        console.warn("No access token in login response");
      }

      return response;
    },
    {
      onSuccess: () => {
        // Revalidate user profile after successful login
        mutate("profile");
      },
    },
  );
}

/**
 * Register hook
 * Creates a new user account
 * User must verify email before accessing the platform
 */
export function useRegister() {
  return useAuthMutation<RegisterDto, RegisterResponseDto>(async (userData) => {
    return await authControllerRegister({ body: userData });
  });
}

/**
 * Verify Email hook
 * Verifies user email with OTP code
 * Returns access token for immediate authentication
 */
export function useVerifyEmail() {
  const { mutate } = useSWRConfig();

  return useAuthMutation<VerifyEmailDto, AuthControllerVerifyEmailResponse>(
    async (verificationData) => {
      const response = await authControllerVerifyEmail({
        body: verificationData,
      });

      // Auto-authenticate after email verification
      const accessToken = extractAccessToken(response.data);
      if (accessToken) {
        setAuthToken(accessToken);
      } else {
        console.warn("No access token in verify email response");
      }

      return response;
    },
    {
      onSuccess: () => {
        mutate("profile");
      },
    },
  );
}

/**
 * Resend OTP hook
 * Requests a new OTP code for email verification
 */
export function useResendOtp() {
  return useAuthMutation<ResendOtpDto, unknown>(async (emailData) => {
    return await authControllerResendOtp({ body: emailData });
  });
}

/**
 * Forgot Password hook
 * Initiates password reset flow by sending OTP to user's email
 * Stores email transiently for reset completion
 */
export function useForgotPassword() {
  return useAuthMutation<ForgotPasswordDto, unknown>(async (emailData) => {
    // Store email in auth store for reset flow
    useAuthStore.getState().setReset(emailData.email, undefined);
    return await authControllerForgotPassword({ body: emailData });
  });
}

/**
 * Reset Password hook
 * Completes password reset with OTP and new password
 * Clears transient reset data on success
 */
export function useResetPassword() {
  return useAuthMutation<ResetPasswordDto, unknown>(
    async (resetData) => {
      return await authControllerResetPassword({ body: resetData });
    },
    {
      onSuccess: () => {
        // Clear transient reset data
        useAuthStore.getState().clearReset();
      },
    },
  );
}

/**
 * Logout hook
 * Invalidates current session and clears all local auth state
 */
export function useLogout() {
  const { mutate } = useSWRConfig();

  const logout = useCallback(async () => {
    try {
      const token = useAuthStore.getState().token || Cookies.get("authToken");
      if (token) {
        await authControllerLogout();
      }
    } catch {
      // Still clear local session if the API call fails (expired token, offline, etc.)
    } finally {
      useAuthStore.getState().clear();
      useUserStore.getState().clearUser();
      useAuthModalStore.getState().closeModal();
      Cookies.remove("authToken");
      Cookies.remove("refreshToken");
      await mutate(() => true, undefined, { revalidate: false });
    }
  }, [mutate]);

  return { logout };
}

/**
 * Change Password hook (authenticated user)
 * Calls POST /auth/change-password with the user's current and new password.
 */
export function useChangePassword() {
  const mutation = useSWRMutation(
    "auth/change-password",
    async (
      _key: string,
      {
        arg,
      }: { arg: { currentPassword: string; newPassword: string } },
    ) => {
      const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
      const token =
        useAuthStore.getState().token || Cookies.get("authToken");

      const response = await fetch(`${baseUrl}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(arg),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data?.message ||
          (Array.isArray(data?.message)
            ? data.message.join(", ")
            : null) ||
          "Password change failed";
        throw new Error(message);
      }

      return data as { message: string };
    },
    { throwOnError: true },
  );

  return {
    trigger: mutation.trigger,
    isMutating: mutation.isMutating,
    error: mutation.error,
  };
}
