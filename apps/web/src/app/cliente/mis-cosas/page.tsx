import { ClientThings } from "@/features/client-auth/flows";
export default async function Page({ searchParams }: { searchParams: Promise<{ businessId?: string }> }) {
  const { businessId } = await searchParams;
  return <ClientThings businessId={typeof businessId === "string" ? businessId : ""} />;
}
