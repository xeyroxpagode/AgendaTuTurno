import { connection } from "next/server";
import { PhoneVerification } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <PhoneVerification />;}
