import { MfaChallenge } from "@/features/client-auth/flows";
import { clientBusinessId } from "@/features/public-store/api";

export default async function Page({ searchParams }: { searchParams: Promise<{ businessId?: string; resume?: string }> }) {
  const query = await searchParams;
  const businessId = clientBusinessId(query.businessId);
  return <MfaChallenge businessId={businessId} resume={Boolean(businessId && query.resume === "1")} />;
}
