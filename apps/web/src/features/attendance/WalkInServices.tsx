import { Button, ErrorState, LoadingState } from "@youngkingz/ui";
import { Plus, X } from "lucide-react";
import { useId } from "react";
import type { StaffServiceOption } from "@/features/staff-services/api";
import "./walk-in-services.css";

export type WalkInServiceDraft = { key: number; service: { id: string; name: string } | null; name: string; minutes: string };

export function WalkInServices({ catalog, busy, failed, onRetry, lines, onAdd, onRemove, onUpdate }: {
  catalog: StaffServiceOption[];
  busy: boolean;
  failed: boolean;
  onRetry: () => void;
  lines: WalkInServiceDraft[];
  onAdd: (service: StaffServiceOption | null) => void;
  onRemove: (key: number) => void;
  onUpdate: (key: number, patch: Partial<Pick<WalkInServiceDraft, "name" | "minutes">>) => void;
}) {
  return <fieldset className="walk-in-services">
    <legend>Servicios realizados</legend>
    {busy ? <LoadingState label="Cargando tus servicios…" /> : failed ? <ErrorState title="Servicios no disponibles"
      message="Podés reintentar la consulta o describir el servicio que realizaste." onRetry={onRetry} /> : catalog.length > 0 && <div className="walk-in-service-options">
      {catalog.map((item) => {
        const selected = lines.find((line) => line.service?.id === item.id);
        return <label key={item.id} className="check-row">
          <input type="checkbox" checked={Boolean(selected)} disabled={!selected && lines.length >= 20}
            onChange={() => selected ? onRemove(selected.key) : onAdd(item)} /><span>{item.name}</span>
        </label>;
      })}
    </div>}
    {lines.length > 0 && <ul className="walk-in-service-lines">{lines.map((line) =>
      <WalkInServiceLine key={line.key} line={line} onRemove={() => onRemove(line.key)} onUpdate={(patch) => onUpdate(line.key, patch)} />
    )}</ul>}
    <Button type="button" variant="secondary" disabled={lines.length >= 20} onClick={() => onAdd(null)}><Plus size={16} aria-hidden="true" />Agregar otro servicio</Button>
  </fieldset>;
}

function WalkInServiceLine({ line, onRemove, onUpdate }: {
  line: WalkInServiceDraft;
  onRemove: () => void;
  onUpdate: (patch: Partial<Pick<WalkInServiceDraft, "name" | "minutes">>) => void;
}) {
  const fieldId = useId();
  return <li className="walk-in-service-line">
    {line.service ? <strong>{line.service.name}</strong> : <label htmlFor={`${fieldId}-name`} className="yk-field">
      Servicio<input id={`${fieldId}-name`} maxLength={120} value={line.name} onChange={(event) => onUpdate({ name: event.target.value })} />
    </label>}
    <label htmlFor={`${fieldId}-minutes`} className="yk-field">Minutos<input id={`${fieldId}-minutes`} type="number" min="0" max="1440"
      aria-label={`Minutos de ${line.service?.name || line.name.trim() || "otro servicio"}`} value={line.minutes} onChange={(event) => onUpdate({ minutes: event.target.value })} /></label>
    <Button type="button" variant="ghost" aria-label={`Quitar ${line.service?.name || line.name.trim() || "otro servicio"}`} onClick={onRemove}><X size={18} aria-hidden="true" /></Button>
  </li>;
}
