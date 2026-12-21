import { LoginForm } from "@/features/auth/LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return <main className="auth-panel" style={{ minHeight: "100dvh" }}>
    <LoginForm reason={reason} />
  </main>;
}
