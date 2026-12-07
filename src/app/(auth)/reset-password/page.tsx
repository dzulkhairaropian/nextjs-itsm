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
import { ResetPasswordForm } from "@/modules/iam/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password | ITSM & ITAM Platform",
  description: "Set a new password for your ITSM & ITAM account.",
};

export default function ResetPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-semibold tracking-tight">
          Set a new password
        </CardTitle>
        <CardDescription>
          Choose a strong password to protect access to your assigned Group and
          Company entities.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<AuthFormSkeleton />}>
          <ResetPasswordForm />
        </Suspense>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        After updating your password, active sessions on other devices will
        require signing in again.
      </CardFooter>
    </Card>
  );
}
