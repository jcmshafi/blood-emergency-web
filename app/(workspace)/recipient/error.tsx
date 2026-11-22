"use client";
import { ErrorRecovery } from "@/components/shared/error-recovery";
export default function RecipientError() {
  return <ErrorRecovery reset={() => window.location.reload()} />;
}
