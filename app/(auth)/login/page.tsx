import type { Metadata } from "next";
import { AuthPageShell } from "@/components/shared/auth-page-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { DemoLoginButtons } from "@/features/auth/demo-login-buttons";
import { safeReturnUrl } from "@/lib/auth/return-url";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Blood Emergency account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string; reason?: string }>;
}) {
  const { returnTo, reason } = await searchParams;
  return (
    <AuthPageShell
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Access your workspace to continue coordinating help."
    >
      {reason === "blocked" && (
        <p role="status" className="mb-5 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          This account cannot sign in. Contact an administrator if you need help.
        </p>
      )}
      <AuthForm mode="login" returnTo={safeReturnUrl(returnTo)} />
      <DemoLoginButtons />
    </AuthPageShell>
  );
}
