"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  KeyRoundIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { resetPasswordAction } from "@/modules/iam/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/modules/iam/validators";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    INITIAL_AUTH_ACTION_STATE,
  );

  if (!token) {
    return (
      <div className="flex flex-col gap-5">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Invalid Recovery Link</AlertTitle>
          <AlertDescription>
            The password reset token is missing or has expired. Request a new
            recovery link.
          </AlertDescription>
        </Alert>

        <Button className="h-11 w-full" asChild>
          <Link href="/forgot-password">Request New Link</Link>
        </Button>

        <Button variant="ghost" className="h-11 w-full" asChild>
          <Link href="/login">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Link>
        </Button>
      </div>
    );
  }

  const passwordErrors = state.fieldErrors?.password;
  const confirmErrors = state.fieldErrors?.confirmPassword;
  const hasBanner = Boolean(state.message) && state.status !== "idle";

  const rules = [
    { label: "At least 12 characters", met: password.length >= 12 },
    { label: "Includes an uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
    { label: "Includes a lowercase letter (a-z)", met: /[a-z]/.test(password) },
    { label: "Includes a number (0-9)", met: /[0-9]/.test(password) },
  ];

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="token" value={token} />

      {hasBanner && (
        <Alert
          variant={
            state.status === "backend_unconfigured" ? "default" : "destructive"
          }
        >
          {state.status === "backend_unconfigured" ? (
            <InfoIcon />
          ) : (
            <AlertCircleIcon />
          )}
          <AlertTitle>
            {state.status === "backend_unconfigured"
              ? "Service Not Connected"
              : "Password Reset Failed"}
          </AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <Field data-invalid={Boolean(passwordErrors?.length) || undefined}>
          <FieldLabel htmlFor="reset-password">New password</FieldLabel>
          <InputGroup className="h-11">
            <InputGroupInput
              id="reset-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 12 characters"
              aria-invalid={Boolean(passwordErrors?.length) || undefined}
              disabled={isPending}
              required
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Hide new password" : "Show new password"
                }
                aria-pressed={showPassword}
                disabled={isPending}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {passwordErrors?.length ? (
            <FieldError>{passwordErrors[0]}</FieldError>
          ) : null}

          <ul className="mt-1 flex flex-col gap-1.5 text-xs text-muted-foreground">
            {rules.map((rule) => (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-2",
                  rule.met ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {rule.met ? (
                  <CheckCircle2Icon className="size-3.5 shrink-0" />
                ) : (
                  <CircleIcon className="size-3.5 shrink-0" />
                )}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </Field>

        <Field data-invalid={Boolean(confirmErrors?.length) || undefined}>
          <FieldLabel htmlFor="reset-confirm">Confirm new password</FieldLabel>
          <InputGroup className="h-11">
            <InputGroupInput
              id="reset-confirm"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              aria-invalid={Boolean(confirmErrors?.length) || undefined}
              disabled={isPending}
              required
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                aria-pressed={showConfirm}
                disabled={isPending}
              >
                {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {confirmErrors?.length ? (
            <FieldError>{confirmErrors[0]}</FieldError>
          ) : null}
        </Field>

        <Button type="submit" className="h-11 w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Saving password...
            </>
          ) : (
            <>
              <KeyRoundIcon data-icon="inline-start" />
              Save New Password
            </>
          )}
        </Button>

        <Button variant="ghost" className="h-11 w-full" asChild>
          <Link href="/login">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Link>
        </Button>
      </FieldGroup>
    </form>
  );
}
