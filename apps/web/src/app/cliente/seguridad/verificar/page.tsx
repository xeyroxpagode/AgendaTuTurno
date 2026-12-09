import { MfaChallenge } from "@/features/client-auth/flows";
import { businessHref } from "@/features/public-store/api";

export default async function Page({ searchParams }: { searchParams: Promise<{ businessId?: string }> }) {
  const { businessId } = await searchParams;
  const booking = typeof businessId === "string" && /^[a-f0-9-]{36}$/i.test(businessId)
    ? businessHref("/reservar", businessId, { resume: "1" })
    : undefined;
  return <MfaChallenge booking={booking} />;
}
