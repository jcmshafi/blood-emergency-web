"use client";

import type { ReactNode } from "react";
import { Label } from "radix-ui";

type FieldAttributes = {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  "aria-required": true | undefined;
};

type FormFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: (attributes: FieldAttributes) => ReactNode;
};

/** Spread attributes onto the control alongside React Hook Form's registration. */
export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FormFieldProps) {
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="grid min-w-0 gap-2">
      <Label.Root
        htmlFor={id}
        className="text-sm font-semibold text-foreground"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-muted-foreground">
            (required)
          </span>
        )}
      </Label.Root>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
