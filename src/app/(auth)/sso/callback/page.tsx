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
      <CardHeader>
        <CardTitle className="text-xl font-semibold tracking-tight">
          Corporate SSO Verification
        </CardTitle>
        <CardDescription>
          Processing the authentication response from your corporate identity
          provider.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<AuthFormSkeleton />}>
          <SsoCallbackView />
        </Suspense>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        Ensure your corporate email is mapped to an active company entity.
      </CardFooter>
    </Card>
  );
}
