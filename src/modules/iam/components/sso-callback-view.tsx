"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  InfoIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const SSO_ERROR_MESSAGES: Record<string, { title: string; detail: string }> = {
  access_denied: {
    title: "SSO Access Denied",
    detail:
      "Your identity provider declined or canceled the sign-in request. Try again or sign in with your corporate email.",
  },
  unassigned_entity: {
    title: "No Company Entity Assigned",
    detail:
      "Your SSO account is valid, but has no active Group or Company assignment in IAM. Contact your Group IT Administrator.",
  },
  session_expired: {
    title: "SSO Session Expired",
    detail:
      "The SSO verification token has expired. Start the sign-in flow again from the login page.",
  },
};

export function SsoCallbackView() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error")?.trim() ?? "";
  const code = searchParams.get("code")?.trim() ?? "";
  const provider = searchParams.get("provider")?.trim() ?? "";

  if (error) {
    const mapped = SSO_ERROR_MESSAGES[error] ?? {
      title: "SSO Authentication Failed",
      detail:
        "An error occurred while processing the callback from your corporate identity provider.",
    };

    return (
      <div className="flex flex-col gap-5">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>{mapped.title}</AlertTitle>
          <AlertDescription>{mapped.detail}</AlertDescription>
        </Alert>

        <Button className="h-11 w-full" asChild>
          <Link href="/login">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Link>
        </Button>
      </div>
    );
  }

  if (code) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary p-4">
          <Spinner className="shrink-0" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              Verifying identity provider response
            </p>
            <p className="text-xs text-muted-foreground">
              Syncing user claims and Group/Company entity permissions.
            </p>
          </div>
        </div>

        <Alert>
          <InfoIcon />
          <AlertTitle>Waiting for Better Auth Callback Integration</AlertTitle>
          <AlertDescription>
            The OIDC/SAML token exchange endpoint will process this
            authorization code once Better Auth handlers are active in Phase
            0.5.
          </AlertDescription>
        </Alert>

        <Button variant="outline" className="h-11 w-full" asChild>
          <Link href="/login">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">
          <ShieldCheckIcon data-icon="inline-start" />
          OIDC / SAML 2.0
        </Badge>
        {provider ? (
          <Badge variant="outline" className="font-mono">
            {provider}
          </Badge>
        ) : null}
      </div>

      <Alert>
        <InfoIcon />
        <AlertTitle>Corporate SSO Not Configured</AlertTitle>
        <AlertDescription>
          Corporate identity provider settings (Microsoft Entra ID, Google
          Workspace, or AD/LDAP) are not connected in this environment yet. Use
          corporate email sign-in or finish SSO setup in Phase 0.5.
        </AlertDescription>
      </Alert>

      <Button className="h-11 w-full" asChild>
        <Link href="/login">
          <ArrowLeftIcon data-icon="inline-start" />
          Sign in with Corporate Email
        </Link>
      </Button>
    </div>
  );
}
