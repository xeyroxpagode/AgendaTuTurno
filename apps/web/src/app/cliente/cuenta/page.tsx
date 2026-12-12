import { ClientAccount } from "@/features/client-auth/flows";
export default async function Page({ searchParams }: { searchParams: Promise<{ businessId?: string }> }) {
  const { businessId } = await searchParams;
  return <ClientAccount businessId={typeof businessId === "string" ? businessId : ""} />;
}
