import { connection } from "next/server";
import { RecoveryCodes } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <RecoveryCodes />;}
