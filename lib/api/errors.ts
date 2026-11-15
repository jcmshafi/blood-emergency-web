export type ApiIssue = { field?: string; message: string };
export type ApiErrorKind = "http" | "network" | "timeout" | "contract";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly kind: ApiErrorKind = "http",
    readonly issues: readonly ApiIssue[] = [],
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Only known form paths may become field errors; everything else is form-level.
export function normalizeFieldErrors<T extends string>(
  error: ApiError,
  fields: readonly T[],
) {
  const fieldErrors: Partial<Record<T, string>> = {};
  const formErrors: string[] = [];
  for (const issue of error.issues) {
    const field = issue.field?.replace(/^body\./, "");
    const known = fields.find((candidate) => candidate === field);
    if (known) fieldErrors[known] ??= issue.message;
    else formErrors.push(issue.message);
  }
  if (!error.issues.length) formErrors.push(error.message);
  return { fieldErrors, formErrors };
}

export function parseRetryAfter(value: string | null, now = Date.now()) {
  if (!value) return undefined;
  const milliseconds = /^\d+(\.\d+)?$/.test(value)
    ? Number(value) * 1000
    : Date.parse(value) - now;
  return Number.isFinite(milliseconds) ? Math.max(0, milliseconds) : undefined;
}

export function shouldRetryRead(failureCount: number, error: unknown) {
  return (
    failureCount < 2 &&
    error instanceof ApiError &&
    (error.kind === "network" ||
      error.kind === "timeout" ||
      (error.kind === "http" &&
        [502, 503, 504].includes(error.status) &&
        error.retryAfterMs === undefined))
  );
}
