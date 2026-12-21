import { connection } from "next/server";
import { Registration } from "@/features/client-auth/flows";
export default async function Page() {
  await connection();return <Registration />;}
