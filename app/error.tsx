"use client";
import { ErrorRecovery } from "@/components/shared/error-recovery";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorRecovery reset={reset} />;
}
