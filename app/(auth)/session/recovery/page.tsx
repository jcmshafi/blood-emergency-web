import { SessionRecovery } from "@/features/auth/session-recovery";
import { safeReturnUrl } from "@/lib/auth/return-url";

export default async function RecoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return <SessionRecovery returnTo={safeReturnUrl(returnTo)} />;
}
