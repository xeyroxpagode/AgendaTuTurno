import { publicStore, type PublicBusiness } from "./api";
import { BusinessPicker } from "./BusinessPicker";

export async function BusinessDirectory({ action, label = "Elegí una barbería", directory }: {
  action: string; label?: string; directory?: { businesses: PublicBusiness[] } | null;
}) {
  const data = directory === undefined ? await publicStore.businesses().catch(() => null) : directory;
  if (!data) return <p role="alert" className="notice error">No pudimos cargar las barberías.</p>;
  if (!data.businesses.length) return <p className="notice">No hay barberías con reservas abiertas.</p>;
  return (
    <form action={action} className="store-directory">
      {action === "/" && <input type="hidden" name="tienda" value="1" />}
      <BusinessPicker businesses={data.businesses} label={label} />
      <button className="yk-button">Continuar</button>
    </form>
  );
}
