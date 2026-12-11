import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldCheckIcon } from "lucide-react";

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
      <CardHeader className="gap-2 px-6 pb-2 pt-7 text-left sm:px-8 sm:pt-8">
        <span className="text-xs font-semibold uppercase tracking-[.16em] text-primary">
          Secure workspace access
        </span>
        <CardTitle className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          Welcome back
        </CardTitle>
        <CardDescription className="max-w-sm leading-relaxed">
          Sign in with your company account to continue to IT operations and employee services.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pt-5 sm:px-8">
        <Suspense fallback={<AuthFormSkeleton />}>
          <LoginForm demoEnabled={demoEnabled} />
        </Suspense>
      </CardContent>
      <CardFooter className="mx-6 mt-2 flex items-start gap-2 border-t border-border bg-transparent px-0 pt-4 text-xs leading-relaxed text-muted-foreground sm:mx-8">
        <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>Sign-in activity is protected and recorded in the system audit log.</span>
      </CardFooter>
    </Card>
  );
}
