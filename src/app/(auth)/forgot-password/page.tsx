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
      <CardHeader>
        <CardTitle className="text-xl font-semibold tracking-tight">
          Reset your password
        </CardTitle>
        <CardDescription>
          Enter your corporate email address to receive a password reset link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        For corporate SSO accounts, manage your credentials through your
        company identity provider.
      </CardFooter>
    </Card>
  );
}
