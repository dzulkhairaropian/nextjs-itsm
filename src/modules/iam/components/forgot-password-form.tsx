"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  InfoIcon,
  MailIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { forgotPasswordAction } from "@/modules/iam/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/modules/iam/validators";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    INITIAL_AUTH_ACTION_STATE,
  );

  const emailErrors = state.fieldErrors?.email;
  const hasBanner = Boolean(state.message) && state.status !== "idle";

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {hasBanner && (
        <Alert
          variant={
            state.status === "validation_error" || state.status === "error"
              ? "destructive"
              : "default"
          }
        >
          {state.status === "submitted" ? (
            <CheckCircle2Icon />
          ) : state.status === "backend_unconfigured" ? (
            <InfoIcon />
          ) : (
            <AlertCircleIcon />
          )}
          <AlertTitle>
            {state.status === "submitted"
              ? "Request Processed"
              : state.status === "backend_unconfigured"
                ? "Email Service Not Connected"
                : "Request Failed"}
          </AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <Field data-invalid={Boolean(emailErrors?.length) || undefined}>
          <FieldLabel htmlFor="forgot-email">Corporate email</FieldLabel>
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            className="h-11"
            aria-invalid={Boolean(emailErrors?.length) || undefined}
            aria-describedby="forgot-email-desc"
            disabled={isPending}
            required
          />
          <FieldDescription id="forgot-email-desc">
            We will send password reset instructions if your corporate email
            address is registered.
          </FieldDescription>
          {emailErrors?.length ? <FieldError>{emailErrors[0]}</FieldError> : null}
        </Field>

        <Button type="submit" className="h-11 w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Sending link...
            </>
          ) : (
            <>
              <MailIcon data-icon="inline-start" />
              Send Reset Link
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
