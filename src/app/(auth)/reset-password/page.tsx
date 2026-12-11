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
      <CardHeader className="gap-2 px-6 pb-2 pt-7 sm:px-8 sm:pt-8">
        <span className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Secure your account</span>
        <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          Create a new password
        </CardTitle>
        <CardDescription className="max-w-sm leading-relaxed">
          Choose a strong password to protect access to your workspace and company data.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-5 sm:px-8">
        <Suspense fallback={<AuthFormSkeleton />}>
          <ResetPasswordForm />
        </Suspense>
      </CardContent>
      <CardFooter className="mx-6 mt-2 border-t border-border bg-transparent px-0 pt-4 text-xs leading-relaxed text-muted-foreground sm:mx-8">
        For your protection, other active sessions will need to sign in again.
      </CardFooter>
    </Card>
  );
}
