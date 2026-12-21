import { connection } from "next/server";
import { StaffPasswordReset } from "@/features/auth/NewPasswordForm";

export default async function StaffRecoveryCallbackPage() {
  await connection();
  return <StaffPasswordReset />;
}
