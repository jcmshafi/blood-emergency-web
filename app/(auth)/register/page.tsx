import type { Metadata } from "next";
import { AuthPageShell } from "@/components/shared/auth-page-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { safeReturnUrl } from "@/lib/auth/return-url";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join Blood Emergency as a donor or recipient.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <AuthPageShell
      eyebrow="Join Blood Emergency"
      title="Create your account"
      description="Choose how you want to take part. You can update your details later."
    >
      <AuthForm mode="register" returnTo={safeReturnUrl(returnTo)} />
    </AuthPageShell>
  );
}
