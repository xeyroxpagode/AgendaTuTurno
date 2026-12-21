import { connection } from "next/server";
import { RecoveryStart } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <RecoveryStart />;}
