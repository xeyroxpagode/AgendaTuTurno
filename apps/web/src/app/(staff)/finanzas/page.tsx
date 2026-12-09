import { OwnerFinanceOverview } from "@/features/finance/OwnerFinanceOverview";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <OwnerFinanceOverview section={view === "OBLIGACIONES" || view === "MOVIMIENTOS" ? view : "RESUMEN"} />;
}
