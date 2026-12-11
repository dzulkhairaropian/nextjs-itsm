import type { Metadata } from "next";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ForgotPasswordForm } from "@/modules/iam/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password | ITSM & ITAM Platform",
  description: "Request a password reset link for your corporate account.",
};

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader className="gap-2 px-6 pb-2 pt-7 sm:px-8 sm:pt-8">
        <span className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Account recovery</span>
        <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          Forgot your password?
        </CardTitle>
        <CardDescription className="max-w-sm leading-relaxed">
          Enter your work email and we’ll send instructions to securely restore access.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-5 sm:px-8">
        <ForgotPasswordForm />
      </CardContent>
      <CardFooter className="mx-6 mt-2 border-t border-border bg-transparent px-0 pt-4 text-xs leading-relaxed text-muted-foreground sm:mx-8">
        Using corporate SSO? Passwords are managed by your company identity provider.
      </CardFooter>
    </Card>
  );
}
