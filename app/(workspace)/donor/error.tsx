"use client";
import { ErrorRecovery } from "@/components/shared/error-recovery";

export default function DonorError() {
  return <ErrorRecovery reset={() => window.location.reload()} />;
}
