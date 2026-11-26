"use client";
import { ErrorRecovery } from "@/components/shared/error-recovery";

export default function AdminRequestsError() {
  return <ErrorRecovery reset={() => window.location.reload()} />;
}
