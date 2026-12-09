import { ProductDetail } from "@/features/orders/ProductCatalog";

export default async function ProductoPage({ params, searchParams }: {
  params: Promise<{ sku: string }>; searchParams: Promise<{ businessId?: string }>;
}) {
  const { sku } = await params;
  const { businessId } = await searchParams;
  return <main className="store-content"><ProductDetail key={`${businessId}:${sku}`} sku={sku.toUpperCase()}
    businessId={typeof businessId === "string" ? businessId : ""} /></main>;
}
