import { ProductCatalog } from "@/features/orders/ProductCatalog";
import { BusinessDirectory } from "@/features/public-store/BusinessDirectory";
import { publicStore } from "@/features/public-store/api";

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ businessId?: string }> }) {
  const { businessId: selection } = await searchParams;
  const directory = selection ? undefined : await publicStore.businesses().catch(() => null);
  const businessId = typeof selection === "string" && selection
    ? selection
    : directory?.businesses.length === 1 ? directory.businesses[0]?.id : undefined;
  return <main className="store-content">
    {typeof businessId === "string" && businessId
      ? <ProductCatalog key={businessId} businessId={businessId} />
      : <><h1>Productos</h1><BusinessDirectory action="/productos" directory={directory} /></>}
  </main>;
}
