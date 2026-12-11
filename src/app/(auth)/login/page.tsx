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
import { LoginForm } from "@/modules/iam/components/login-form";
import { isDemoLoginEnabled } from "@/modules/iam/demo-session";

export const metadata: Metadata = {
  title: "Sign In | ITSM & ITAM Platform",
  description:
    "Sign in to the IT asset management, equipment handover, and service desk console.",
};

export default function LoginPage() {
  const demoEnabled = isDemoLoginEnabled();

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Sign in to your account
        </CardTitle>
        <CardDescription>
          Use your corporate email to access the IT console or employee portal
          for your assigned entities.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<AuthFormSkeleton />}>
          <LoginForm demoEnabled={demoEnabled} />
        </Suspense>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground">
        All sign-in events and permission changes are recorded in the system
        audit log.
      </CardFooter>
    </Card>
  );
}
