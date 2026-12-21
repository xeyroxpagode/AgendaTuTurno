import { connection } from "next/server";
import { AuthenticatorSetup } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <AuthenticatorSetup />;}
