import { describe, expect, it } from "vitest";

import {
  loginSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
} from "@/modules/iam/validators";

describe("IAM validators", () => {
  it("blocks open-redirect payloads and permits safe relative paths", () => {
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/c/DB/assets?q=laptop")).toBe(
      "/c/DB/assets?q=laptop",
    );
  });

  it("validates login credentials and password complexity", () => {
    expect(
      loginSchema.safeParse({ email: "admin@group-a.local", password: "secret" })
        .success,
    ).toBe(true);

    expect(
      resetPasswordSchema.safeParse({
        token: "tok_123",
        password: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        token: "tok_123",
        password: "StrongPassword123",
        confirmPassword: "StrongPassword123",
      }).success,
    ).toBe(true);
  });
});
