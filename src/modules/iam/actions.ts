"use server";

import { APIError } from "better-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getBetterAuth, isAuthBackendConfigured } from "@/core/auth/auth";
import { resolveActorFromDatabase } from "@/core/auth/session";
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

/**
 * Validates credentials and delegates authentication to Better Auth once
 * PostgreSQL and Better Auth are configured.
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

  let signedIn = false;
  try {
    await getBetterAuth().api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
        rememberMe: parsed.data.rememberMe,
      },
      headers: await headers(),
    });
    signedIn = true;
  } catch (error) {
    const message =
      error instanceof APIError
        ? error.message
        : "Unable to sign in. Please verify your email and password.";
    return {
      ok: false,
      status: "error",
      message,
      redirectTo: safeRedirect,
    };
  }

  if (signedIn) {
    let targetRedirect = safeRedirect;
    try {
      const actor = await resolveActorFromDatabase(
        parsed.data.email,
        parsed.data.email,
      );
      if (actor?.roleSlug === "employee" && safeRedirect === "/dashboard") {
        targetRedirect = "/portal";
      } else if (actor && safeRedirect === "/dashboard") {
        targetRedirect = actor.allowedPaths.includes("grpa")
          ? "/g/dashboard"
          : `/c/${actor.homeEntityCode === "GRPA" ? "DB" : actor.homeEntityCode}/dashboard`;
      }
    } catch {
      // Fallback to requested safeRedirect if actor resolution encounters a transient error
    }
    redirect(targetRedirect);
  }

  return {
    ok: false,
    status: "error",
    message: "Unable to complete sign-in.",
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

  try {
    await getBetterAuth().api.requestPasswordReset({
      body: {
        email: parsed.data.email,
        redirectTo: "/reset-password",
      },
      headers: await headers(),
    });
  } catch {
    // Intentionally swallow errors to preserve non-enumerating response.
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

  try {
    await getBetterAuth().api.resetPassword({
      body: {
        newPassword: parsed.data.password,
        token: parsed.data.token,
      },
      headers: await headers(),
    });
  } catch (error) {
    const message =
      error instanceof APIError
        ? error.message
        : "Reset link is invalid or expired.";
    return {
      ok: false,
      status: "error",
      message,
    };
  }

  return {
    ok: true,
    status: "submitted",
    message: "Your password has been updated. You can now sign in.",
    redirectTo: "/login",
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
  if (isAuthBackendConfigured()) {
    try {
      await getBetterAuth().api.signOut({
        headers: await headers(),
      });
    } catch {
      // Ignore Better Auth signout errors when in demo-only mode
    }
  }
  await clearDemoSession();
  redirect("/login");
}
