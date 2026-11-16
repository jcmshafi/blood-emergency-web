"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type FieldPath, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { currentUserSchema, type CurrentUser } from "@/lib/api/contracts";
import { ApiError, normalizeFieldErrors } from "@/lib/api/errors";
import { browserApi } from "@/lib/api/browser";
import { loginSchema, registrationFormSchema } from "@/lib/validation/auth";
import type { WorkspaceRole } from "@/lib/navigation";

const bloodGroups = [
  ["A_POSITIVE", "A+"],
  ["A_NEGATIVE", "A−"],
  ["B_POSITIVE", "B+"],
  ["B_NEGATIVE", "B−"],
  ["AB_POSITIVE", "AB+"],
  ["AB_NEGATIVE", "AB−"],
  ["O_POSITIVE", "O+"],
  ["O_NEGATIVE", "O−"],
] as const;

type AuthFormProps = {
  mode: "login" | "register";
  returnTo: string;
};

const roleHome: Record<WorkspaceRole, string> = {
  ADMIN: "/admin",
  DONOR: "/donor",
  RECIPIENT: "/recipient",
};

function destinationFor(user: CurrentUser, returnTo: string) {
  const requestedRole = returnTo.startsWith("/admin")
    ? "ADMIN"
    : returnTo.startsWith("/donor")
      ? "DONOR"
      : returnTo.startsWith("/recipient")
        ? "RECIPIENT"
        : undefined;
  if (requestedRole && requestedRole !== user.role) return roleHome[user.role];
  return returnTo === "/" ? roleHome[user.role] : returnTo || roleHome[user.role];
}

export function AuthForm({ mode, returnTo }: AuthFormProps) {
  const isRegister = mode === "register";
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);
  const schema = isRegister ? registrationFormSchema : loginSchema;
  type FormValues = z.input<typeof registrationFormSchema>;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as unknown as Resolver<FormValues>,
    defaultValues: {
      email: "",
      password: "",
      name: "",
      role: "RECIPIENT",
      phone: "",
      address: "",
      bloodGroup: undefined,
      confirmPassword: "",
    },
  });

  async function submit(values: FormValues) {
    setFormError(undefined);
    setPending(true);
    const payload = {
      email: values.email,
      password: values.password,
      name: values.name,
      role: values.role,
      phone: values.phone,
      address: values.address,
      bloodGroup: values.bloodGroup,
      latitude: values.latitude,
      longitude: values.longitude,
    };
    try {
      const result = await browserApi(
        isRegister ? "/auth/register" : "/auth/login",
        currentUserSchema,
        {
          method: "POST",
          body: isRegister ? payload : { email: values.email, password: values.password },
        },
      );
      window.location.assign(destinationFor(result.data, returnTo));
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = isRegister
          ? (["name", "email", "password", "role", "phone", "address", "bloodGroup"] as const)
          : (["email", "password"] as const);
        const normalized = normalizeFieldErrors(error, fields);
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          if (message) form.setError(field as FieldPath<FormValues>, { message });
        }
        const retry = error.retryAfterMs
          ? ` Try again in ${Math.ceil(error.retryAfterMs / 1000)} seconds.`
          : "";
        setFormError(
          normalized.formErrors.length
            ? normalized.formErrors.join(" ")
            : error.issues.length
              ? undefined
              : `${error.message}${retry}`,
        );
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setPending(false);
    }
  }

  const errors = form.formState.errors;
  return (
    <form className="grid gap-5" noValidate onSubmit={form.handleSubmit(submit)}>
      {isRegister && (
        <FormField id="name" label="Full name" required error={errors.name?.message}>
          {(attributes) => (
            <Input autoComplete="name" {...attributes} {...form.register("name")} />
          )}
        </FormField>
      )}
      <FormField id="email" label="Email address" required error={errors.email?.message}>
        {(attributes) => (
          <Input type="email" autoComplete="email" inputMode="email" {...attributes} {...form.register("email")} />
        )}
      </FormField>
      {isRegister && (
        <FormField id="role" label="I want to join as" required error={errors.role?.message}>
          {(attributes) => (
            <select className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base" {...attributes} {...form.register("role")}>
              <option value="RECIPIENT">Recipient</option>
              <option value="DONOR">Donor</option>
            </select>
          )}
        </FormField>
      )}
      {isRegister && form.watch("role") === "DONOR" && (
        <FormField id="bloodGroup" label="Blood group" hint="You can add this now or complete your profile later." error={errors.bloodGroup?.message}>
          {(attributes) => (
            <select className="min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base" {...attributes} {...form.register("bloodGroup")}>
              <option value="">Select blood group (optional)</option>
              {bloodGroups.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        </FormField>
      )}
      {isRegister && (
        <FormField id="phone" label="Phone number" hint="Optional" error={errors.phone?.message}>
          {(attributes) => <Input type="tel" autoComplete="tel" {...attributes} {...form.register("phone")} />}
        </FormField>
      )}
      <FormField id="password" label="Password" required error={errors.password?.message}>
        {(attributes) => <Input type="password" autoComplete={isRegister ? "new-password" : "current-password"} {...attributes} {...form.register("password")} />}
      </FormField>
      {isRegister && (
        <FormField id="confirmPassword" label="Confirm password" required error={errors.confirmPassword?.message}>
          {(attributes) => <Input type="password" autoComplete="new-password" {...attributes} {...form.register("confirmPassword")} />}
        </FormField>
      )}
      {formError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{formError}</p>}
      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? (isRegister ? "Creating account…" : "Signing in…") : (isRegister ? "Create account" : "Sign in")}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {isRegister ? "Already have an account?" : "New to Blood Emergency?"}{" "}
        <Link className="font-semibold text-primary underline-offset-4 hover:underline" href={isRegister ? `/login?returnTo=${encodeURIComponent(returnTo)}` : `/register?returnTo=${encodeURIComponent(returnTo)}`}>
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
      <p className="text-center text-xs leading-5 text-muted-foreground">
        {isRegister ? "Registration is available for donors and recipients. Administrator accounts are provisioned separately." : "Your session is protected with secure, server-managed cookies."}
      </p>
    </form>
  );
}
