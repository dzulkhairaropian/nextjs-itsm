"use server";

import { redirect } from "next/navigation";

import {
  clearDemoSession,
  isDemoLoginEnabled,
  setDemoSession,
} from "./demo-session";
import {
  type AuthActionState,
  demoRoleSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
} from "./validators";

function isAuthBackendConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL?.trim() && process.env.BETTER_AUTH_SECRET?.trim(),
  );
}

/**
 * Validates credentials and delegates authentication to Better Auth once
 * PostgreSQL and Better Auth are configured in Phase 0.2/0.5.
 */
export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    rememberMe: formData.get("rememberMe") === "on",
    redirectTo: formData.get("redirectTo") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      status: "validation_error",
      message: "Please check your email and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const safeRedirect = sanitizeRedirectPath(parsed.data.redirectTo);

  if (!isAuthBackendConfigured()) {
    return {
      ok: false,
      status: "backend_unconfigured",
      message:
        "Authentication service (PostgreSQL & Better Auth) is not connected yet. Complete the Phase 0 database and environment setup first.",
      redirectTo: safeRedirect,
    };
  }

  return {
    ok: false,
    status: "error",
    message:
      "Better Auth handler is not initialized in src/core/auth/. Connect auth.api.signInEmail() in Phase 0.5.",
    redirectTo: safeRedirect,
  };
}

/**
 * Validates forgot-password request. Always returns a non-enumerating response
 * once the email service and Better Auth backend are connected.
 */
export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      status: "validation_error",
      message: "Enter a valid corporate email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!isAuthBackendConfigured()) {
    return {
      ok: false,
      status: "backend_unconfigured",
      message:
        "Password recovery service (PostgreSQL, Better Auth, & SMTP) is not connected yet. Complete the Phase 0 setup first.",
    };
  }

  return {
    ok: true,
    status: "submitted",
    message:
      "If that email address is registered and active, password reset instructions have been sent.",
  };
}

/**
 * Validates token and password strength for password reset.
 */
export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      status: "validation_error",
      message: "Please check your new password requirements.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!isAuthBackendConfigured()) {
    return {
      ok: false,
      status: "backend_unconfigured",
      message:
        "Password reset service (PostgreSQL & Better Auth) is not connected yet. Complete the Phase 0 setup first.",
    };
  }

  return {
    ok: false,
    status: "error",
    message:
      "Better Auth handler is not initialized in src/core/auth/. Connect auth.api.resetPassword() in Phase 0.5.",
  };
}

/**
 * Signs in to a strictly non-production demo preview session for Admin or User.
 */
export async function demoLoginAction(
  rawRole: string,
): Promise<AuthActionState> {
  if (!isDemoLoginEnabled()) {
    return {
      ok: false,
      status: "error",
      message: "Demo login is disabled in this environment.",
    };
  }

  const parsed = demoRoleSchema.safeParse(rawRole);
  if (!parsed.success) {
    return {
      ok: false,
      status: "validation_error",
      message: "Invalid demo account role.",
    };
  }

  const profile = await setDemoSession(parsed.data);
  redirect(profile.landingPath);
}

/**
 * Clears the demo preview session and returns to the login page.
 */
export async function demoLogoutAction(): Promise<void> {
  await clearDemoSession();
  redirect("/login");
}
