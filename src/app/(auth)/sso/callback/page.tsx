import { Suspense } from "react";
import type { Metadata } from "next";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthFormSkeleton } from "@/modules/iam/components/auth-shell-skeleton";
import { SsoCallbackView } from "@/modules/iam/components/sso-callback-view";

export const metadata: Metadata = {
  title: "SSO Callback | ITSM & ITAM Platform",
  description:
    "Verify the authentication response from your corporate identity provider.",
};

export default function SsoCallbackPage() {
  return (
    <Card>
      <CardHeader className="gap-2 px-6 pb-2 pt-7 sm:px-8 sm:pt-8">
        <span className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Identity verification</span>
        <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          Connecting your account
        </CardTitle>
        <CardDescription className="max-w-sm leading-relaxed">
          We’re securely verifying your sign-in with your company identity provider.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-5 sm:px-8">
        <Suspense fallback={<AuthFormSkeleton />}>
          <SsoCallbackView />
        </Suspense>
      </CardContent>
      <CardFooter className="mx-6 mt-2 border-t border-border bg-transparent px-0 pt-4 text-xs leading-relaxed text-muted-foreground sm:mx-8">
        Access is granted according to your company account and assigned permissions.
      </CardFooter>
    </Card>
  );
}
