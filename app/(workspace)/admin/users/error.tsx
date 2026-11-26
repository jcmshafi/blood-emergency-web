"use client";
import { ErrorRecovery } from "@/components/shared/error-recovery";

export default function Error() {
  return <ErrorRecovery reset={() => window.location.reload()} />;
}
