"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  Building2Icon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LogInIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";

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
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="redirectTo" value={redirectTo} />

      {activeBanner ? (
        <Alert
          variant={
            activeBanner.status === "backend_unconfigured"
              ? "default"
              : "destructive"
          }
        >
          {activeBanner.status === "backend_unconfigured" ? (
            <InfoIcon />
          ) : (
            <AlertCircleIcon />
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
          <FieldLabel htmlFor="login-email">Corporate email</FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            className="h-11"
            aria-invalid={Boolean(emailErrors?.length) || undefined}
            aria-describedby={emailErrors?.length ? "login-email-err" : undefined}
            disabled={isBusy}
            required
          />
          {emailErrors?.length ? (
            <FieldError id="login-email-err">
              {emailErrors[0]}
            </FieldError>
          ) : null}
        </Field>

        <Field data-invalid={Boolean(passwordErrors?.length) || undefined}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="login-password">Password</FieldLabel>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <InputGroup className="h-11">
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
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={isBusy}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {passwordErrors?.length ? (
            <FieldError id="login-password-err">
              {passwordErrors[0]}
            </FieldError>
          ) : null}
        </Field>

        <Field orientation="horizontal">
          <Checkbox
            id="login-remember"
            name="rememberMe"
            disabled={isBusy}
          />
          <FieldLabel htmlFor="login-remember" className="font-normal">
            Keep me signed in on this device
          </FieldLabel>
        </Field>

        <Button
          type="submit"
          className="h-11 w-full"
          disabled={isBusy}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Signing in...
            </>
          ) : (
            <>
              <LogInIcon data-icon="inline-start" />
              Sign in to Workspace
            </>
          )}
        </Button>

        <FieldSeparator>or continue with</FieldSeparator>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full"
          asChild
        >
          <Link
            href="/sso/callback?provider=enterprise"
            aria-disabled={isBusy || undefined}
          >
            <Building2Icon data-icon="inline-start" />
            Sign in with Corporate SSO
          </Link>
        </Button>

        {demoEnabled ? (
          <>
            <FieldSeparator>or quick demo login</FieldSeparator>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="secondary"
                className="h-11 w-full"
                disabled={isBusy}
                onClick={() => handleDemoLogin("admin")}
              >
                {isDemoPending && pendingDemoRole === "admin" ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    Entering Admin...
                  </>
                ) : (
                  <>
                    <ShieldCheckIcon data-icon="inline-start" />
                    Demo Admin
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full"
                disabled={isBusy}
                onClick={() => handleDemoLogin("user")}
              >
                {isDemoPending && pendingDemoRole === "user" ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    Entering User...
                  </>
                ) : (
                  <>
                    <UserIcon data-icon="inline-start" />
                    Demo User
                  </>
                )}
              </Button>
            </div>
            <FieldDescription className="text-xs">
              Demo Admin opens the Group IT Console. Demo User opens the PT Daya
              Buana Employee Portal.
            </FieldDescription>
          </>
        ) : null}
      </FieldGroup>
    </form>
  );
}
