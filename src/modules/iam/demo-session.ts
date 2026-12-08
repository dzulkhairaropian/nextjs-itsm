import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";

export type DemoRole = "admin" | "user";

export type DemoAccountProfile = {
  role: DemoRole;
  name: string;
  email: string;
  roleLabel: string;
  entityCode: string;
  entityName: string;
  landingPath: string;
};

export const DEMO_ACCOUNTS: Record<DemoRole, DemoAccountProfile> = {
  admin: {
    role: "admin",
    name: "Alex Pratama",
    email: "admin@group-a.local",
    roleLabel: "Group IT Admin",
    entityCode: "GRPA",
    entityName: "Group A (All Companies)",
    landingPath: "/g/dashboard",
  },
  user: {
    role: "user",
    name: "Dina Kusuma",
    email: "dina.kusuma@pt-db.local",
    roleLabel: "Employee (Finance)",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    landingPath: "/portal",
  },
};

const DEMO_COOKIE_NAME = "itsm_demo_session";
const DEMO_MAX_AGE_SECONDS = 60 * 60 * 8;

export function isDemoLoginEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_DEMO_LOGIN === "true"
  );
}

function getSigningSecret(): string {
  return (
    process.env.BETTER_AUTH_SECRET?.trim() ||
    "local-dev-demo-preview-secret-not-for-production"
  );
}

function signPayload(payloadB64: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export async function setDemoSession(role: DemoRole): Promise<DemoAccountProfile> {
  if (!isDemoLoginEnabled()) {
    throw new Error("Demo login is disabled.");
  }

  const profile = DEMO_ACCOUNTS[role];
  const payload = JSON.stringify({
    role: profile.role,
    exp: Date.now() + DEMO_MAX_AGE_SECONDS * 1000,
  });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const signature = signPayload(payloadB64);

  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE_NAME, `${payloadB64}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEMO_MAX_AGE_SECONDS,
  });

  return profile;
}

export async function getDemoSession(): Promise<DemoAccountProfile | null> {
  if (!isDemoLoginEnabled()) {
    return null;
  }

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  const parts = rawCookie.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, receivedSig] = parts;
  if (!payloadB64 || !receivedSig) return null;

  const expectedSig = signPayload(payloadB64);
  const receivedBuf = Buffer.from(receivedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    receivedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    return null;
  }

  await io();

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { role?: unknown; exp?: unknown };

    if (
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now() ||
      (parsed.role !== "admin" && parsed.role !== "user")
    ) {
      return null;
    }

    return DEMO_ACCOUNTS[parsed.role];
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export async function clearDemoSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE_NAME);
}
