import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Corporate email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(false),
  redirectTo: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Corporate email is required.")
    .email("Enter a valid email address."),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Recovery token is missing."),
    password: z
      .string()
      .min(12, "Password must be at least 12 characters.")
      .regex(/[A-Z]/, "Password must include at least 1 uppercase letter.")
      .regex(/[a-z]/, "Password must include at least 1 lowercase letter.")
      .regex(/[0-9]/, "Password must include at least 1 number."),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const demoRoleSchema = z.union([z.literal("admin"), z.literal("user")]);

export type DemoRoleInput = z.infer<typeof demoRoleSchema>;

export type AuthActionState = {
  ok: boolean;
  status:
    | "idle"
    | "validation_error"
    | "backend_unconfigured"
    | "submitted"
    | "error";
  message: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string[]>;
};

export const INITIAL_AUTH_ACTION_STATE: AuthActionState = {
  ok: false,
  status: "idle",
  message: "",
};

/**
 * Prevents open-redirect attacks by permitting only relative internal paths.
 */
export function sanitizeRedirectPath(
  rawPath?: string | null,
  fallback = "/dashboard",
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }
  return trimmed;
}
