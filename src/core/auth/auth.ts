import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { getDb } from "@/db";
import { sendPasswordResetEmail } from "@/lib/mailer";
import {
  authAccount,
  authSession,
  authUser,
  authVerification,
} from "@/modules/iam/auth-schema";

export function isAuthBackendConfigured(): boolean {
  const dbUrl = process.env.DATABASE_URL?.trim();
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  return Boolean(
    dbUrl &&
      secret &&
      !secret.startsWith("replace-with-"),
  );
}

function createBetterAuthInstance() {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret || !process.env.DATABASE_URL?.trim()) {
    throw new Error(
      "Better Auth requires DATABASE_URL and BETTER_AUTH_SECRET to be configured.",
    );
  }

  const baseURL =
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000";

  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      async sendResetPassword({ user, url }) {
        const result = await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl: url,
        });
        if (!result.ok && process.env.NODE_ENV !== "production") {
          console.info(
            `[better-auth] Password reset link generated for ${user.email}: ${url} (Mailpit skipped: ${result.error})`,
          );
        }
      },
    },
    plugins: [nextCookies()],
  });
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;

declare global {
  var __itsmBetterAuth: BetterAuthInstance | undefined;
}

export function getBetterAuth(): BetterAuthInstance {
  if (!globalThis.__itsmBetterAuth) {
    globalThis.__itsmBetterAuth = createBetterAuthInstance();
  }
  return globalThis.__itsmBetterAuth;
}
