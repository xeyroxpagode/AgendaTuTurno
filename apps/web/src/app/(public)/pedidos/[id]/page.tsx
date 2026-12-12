import { GuestOrderTracking } from "@/features/orders/ProductCatalog";

export default async function PedidoPublicoPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ businessId?: string }>;
}) {
  const { id } = await params;
  const { businessId } = await searchParams;
  return <main className="store-content"><GuestOrderTracking orderId={id} businessId={typeof businessId === "string" ? businessId : ""} /></main>;
}
