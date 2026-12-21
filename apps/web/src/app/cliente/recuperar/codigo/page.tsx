import { connection } from "next/server";
import { RecoveryComplete } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <RecoveryComplete />;}
