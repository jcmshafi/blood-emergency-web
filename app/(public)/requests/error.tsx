"use client";

import { ErrorRecovery } from "@/components/shared/error-recovery";

export default function RequestsError() {
  // Repeat the server read as well as resetting the failed route segment.
  return <ErrorRecovery reset={() => window.location.reload()} />;
}
