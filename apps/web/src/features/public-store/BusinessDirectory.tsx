import { publicStore, type PublicBusiness } from "./api";
import { BusinessPicker } from "./BusinessPicker";

// El entorno QA siembra cientos de negocios de prueba con vocabulario técnico
// interno en el nombre (E2E, Integration, Fault, ErrorCodes, etc.). No deben
// presentarse como escaparate comercial. Filtrado de presentación (N1/N2), sin
// tocar consultas ni permisos: el acceso directo por businessId sigue intacto.
const QA_MARKERS = /(e2e|integration|integrity|fault|errorcodes|\b[uf]0\d\b)/i;

export async function BusinessDirectory({ action, label = "Elegí una barbería", directory }: {
  action: string; label?: string; directory?: { businesses: PublicBusiness[] } | null;
}) {
  const data = directory === undefined ? await publicStore.businesses().catch(() => null) : directory;
  if (!data) return <p role="alert" className="notice error">No pudimos cargar las barberías.</p>;
  const visible = data.businesses
    .filter((business) => !QA_MARKERS.test(business.name))
    .slice(0, 24);
  if (!visible.length) return <p className="notice">No hay barberías disponibles en este momento.</p>;
  return (
    <form action={action} className="store-directory">
      {action === "/" && <input type="hidden" name="tienda" value="1" />}
      <BusinessPicker businesses={visible} label={label} />
      <button className="yk-button">Continuar</button>
    </form>
  );
}
