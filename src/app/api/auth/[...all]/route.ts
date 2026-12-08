import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";

import { getBetterAuth, isAuthBackendConfigured } from "@/core/auth/auth";

function unconfiguredResponse() {
  return NextResponse.json(
    {
      ok: false,
      error:
        "Authentication service (PostgreSQL & Better Auth) is not configured yet.",
    },
    { status: 503 },
  );
}

export async function GET(request: Request): Promise<Response> {
  if (!isAuthBackendConfigured()) {
    return unconfiguredResponse();
  }
  const { GET: handler } = toNextJsHandler(getBetterAuth());
  return handler(request);
}

export async function POST(request: Request): Promise<Response> {
  if (!isAuthBackendConfigured()) {
    return unconfiguredResponse();
  }
  const { POST: handler } = toNextJsHandler(getBetterAuth());
  return handler(request);
}
