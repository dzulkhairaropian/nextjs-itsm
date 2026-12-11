"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LogInIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { demoLoginAction, loginAction } from "@/modules/iam/actions";
import {
  type AuthActionState,
  INITIAL_AUTH_ACTION_STATE,
  sanitizeRedirectPath,
} from "@/modules/iam/validators";

export function LoginForm({ demoEnabled = false }: { demoEnabled?: boolean }) {
  const searchParams = useSearchParams();
  const redirectTo = sanitizeRedirectPath(searchParams.get("redirectTo"));
  const [showPassword, setShowPassword] = useState(false);
  const [pendingDemoRole, setPendingDemoRole] = useState<"admin" | "user" | null>(
    null,
  );
  const [demoError, setDemoError] = useState<AuthActionState | null>(null);
  const [isDemoPending, startDemoTransition] = useTransition();

  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_AUTH_ACTION_STATE,
  );

  const isBusy = isPending || isDemoPending;
  const activeBanner = demoError ?? (state.message && state.status !== "idle" ? state : null);
  const emailErrors = state.fieldErrors?.email;
  const passwordErrors = state.fieldErrors?.password;

  function handleDemoLogin(role: "admin" | "user") {
    setDemoError(null);
    setPendingDemoRole(role);
    startDemoTransition(async () => {
      const result = await demoLoginAction(role);
      if (result && !result.ok) {
        setDemoError(result);
        setPendingDemoRole(null);
      }
    });
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="redirectTo" value={redirectTo} />

      {activeBanner ? (
        <Alert
          variant={
            activeBanner.status === "backend_unconfigured"
              ? "default"
              : "destructive"
          }
          className="animate-in fade-in slide-in-from-top-2"
        >
          {activeBanner.status === "backend_unconfigured" ? (
            <InfoIcon className="h-4 w-4" />
          ) : (
            <AlertCircleIcon className="h-4 w-4" />
          )}
          <AlertTitle>
            {activeBanner.status === "backend_unconfigured"
              ? "Authentication Not Connected"
              : "Sign In Failed"}
          </AlertTitle>
          <AlertDescription>{activeBanner.message}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field data-invalid={Boolean(emailErrors?.length) || undefined}>
          <FieldLabel htmlFor="login-email" className="text-sm font-semibold">
            Corporate email
          </FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            className="h-11 rounded-md bg-background px-3.5 transition-all duration-200"
            aria-invalid={Boolean(emailErrors?.length) || undefined}
            aria-describedby={emailErrors?.length ? "login-email-err" : undefined}
            disabled={isBusy}
            required
          />
          {emailErrors?.length ? (
            <FieldError id="login-email-err" className="animate-in fade-in slide-in-from-top-1">
              {emailErrors[0]}
            </FieldError>
          ) : null}
        </Field>

        <Field data-invalid={Boolean(passwordErrors?.length) || undefined}>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <FieldLabel htmlFor="login-password" className="text-sm font-semibold">
              Password
            </FieldLabel>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <InputGroup className="h-11 rounded-md bg-background">
            <InputGroupInput
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(passwordErrors?.length) || undefined}
              aria-describedby={
                passwordErrors?.length ? "login-password-err" : undefined
              }
              disabled={isBusy}
              required
              className="transition-all duration-200"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={isBusy}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {passwordErrors?.length ? (
            <FieldError id="login-password-err" className="animate-in fade-in slide-in-from-top-1">
              {passwordErrors[0]}
            </FieldError>
          ) : null}
        </Field>

        <Field orientation="horizontal" className="gap-2">
          <Checkbox
            id="login-remember"
            name="rememberMe"
            disabled={isBusy}
            className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
          />
          <FieldLabel htmlFor="login-remember" className="font-normal text-sm text-muted-foreground">
            Keep me signed in on this device
          </FieldLabel>
        </Field>

        <Button
          type="submit"
          className="h-10 w-full rounded-md bg-primary hover:bg-primary/90 active:bg-primary text-primary-foreground shadow-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isBusy}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" className="h-4 w-4" />
              Signing in...
            </>
          ) : (
            <>
              <LogInIcon data-icon="inline-start" className="h-4 w-4" />
              Sign in to Workspace
            </>
          )}
        </Button>

        <FieldSeparator className="relative mb-4">
          <span className="relative bg-background px-2 text-xs text-muted-foreground">
            or continue with
          </span>
        </FieldSeparator>

        <Button
          type="button"
          variant="outline"
          className="h-10 w-full rounded-md gap-2 border-border hover:bg-accent hover:border-accent-foreground/10 transition-all duration-200 disabled:opacity-50"
          asChild
          aria-disabled={isBusy}
        >
          <Link
            href="/sso/callback?provider=enterprise"
            className="flex items-center justify-center gap-2 w-full"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0">
              <path fill="#F25022" d="M1 1h10v10H1z" />
              <path fill="#7FBA00" d="M13 1h10v10H13z" />
              <path fill="#00A4EF" d="M1 13h10v10H1z" />
              <path fill="#FFB900" d="M13 13h10v10H13z" />
            </svg>
            <span>Sign in with Corporate SSO</span>
          </Link>
        </Button>

        {demoEnabled ? (
          <>
            <FieldSeparator className="relative mb-4">
              <span className="relative bg-background px-2 text-xs text-muted-foreground">
                or quick demo login
              </span>
            </FieldSeparator>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="secondary"
                className="h-10 w-full rounded-md gap-2 hover:bg-secondary/80 transition-all duration-200 disabled:opacity-50"
                disabled={isBusy}
                onClick={() => handleDemoLogin("admin")}
              >
                {isDemoPending && pendingDemoRole === "admin" ? (
                  <>
                    <Spinner data-icon="inline-start" className="h-4 w-4" />
                    Entering Admin...
                  </>
                ) : (
                  <>
                    <ShieldCheckIcon data-icon="inline-start" className="h-4 w-4" />
                    Demo Admin
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-md gap-2 border-border hover:bg-accent hover:border-accent-foreground/10 transition-all duration-200 disabled:opacity-50"
                disabled={isBusy}
                onClick={() => handleDemoLogin("user")}
              >
                {isDemoPending && pendingDemoRole === "user" ? (
                  <>
                    <Spinner data-icon="inline-start" className="h-4 w-4" />
                    Entering User...
                  </>
                ) : (
                  <>
                    <UserIcon data-icon="inline-start" className="h-4 w-4" />
                    Demo User
                  </>
                )}
              </Button>
            </div>
            <FieldDescription className="text-xs text-center text-muted-foreground mt-2">
              Demo Admin opens the Group IT Console. Demo User opens the PT Daya
              Buana Employee Portal.
            </FieldDescription>
          </>
        ) : null}
      </FieldGroup>
    </form>
  );
}
