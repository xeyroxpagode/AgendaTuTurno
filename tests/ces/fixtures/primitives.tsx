import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ActionRow, Amount, Avatar, Badge, BottomSheet, BookingReview, BookingStep,
  BookingTicket, CommercialSection, DatePicker, DetailGroup, EntityRow,
  EntitySelector, FilterControl, LoadingState, Media, Metric, PaymentMethodSelector,
  PaymentSummary, Quantity, SectionHeader, SelectionRow, Separator,
  TimeSlot, Timeline, Toggle, WorkGallery, AgendaRow,
} from "../../../packages/ui/src/index";

// Harness aislado sobre exports productivos reales. No certifica integración API/DB.
function Fixture() {
  const [checked, setChecked] = useState(false);
  const [entity, setEntity] = useState<string | null>(null);
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [time, setTime] = useState("");
  const [payment, setPayment] = useState<string | null>(null);
  const [date, setDate] = useState("2026-12-08");

  return <main style={{ padding: 16, display: "grid", gap: 16 }}>
    <h1>Fixture CES · primitivas reales</h1>

    <Toggle label="Disponibilidad pública" checked={checked} onChange={setChecked} />
    <p data-testid="toggle-state">{String(checked)}</p>

    <FilterControl label="Estado" options={[
      { value: "ALL", label: "Todos" },
      { value: "NO_SHOW", label: "Ausentes" },
    ]} value={status === "ALL" ? [] : [status]} onChange={(v) => setStatus(v[0] ?? "ALL")} />
    <p data-testid="filter-state">{status}</p>

    <EntitySelector label="Seleccionar cliente" value={entity} onChange={setEntity}
      options={[{ id: "c1", label: "Ana Pérez", subtitle: "1155551234" }, { id: "c2", label: "Juan Gómez" }]} />
    <p data-testid="entity-state">{entity ?? "none"}</p>

    <EntityRow label="Pomada mate" subtitle="Producto de venta" trailing={<Badge variant="success">Disponible</Badge>} />
    <SelectionRow label="Corte clásico" selected={selected} onSelect={() => setSelected(!selected)} />
    <p data-testid="selection-state">{String(selected)}</p>
    <ActionRow label="Registrar llegada" onAction={() => {}} />
    <SectionHeader title="Resumen" subtitle="Detalle de la sesión" />
    <Separator />

    <Avatar label="Ana Pérez" initials="AP" size="md" />
    <Amount value={1500} currency="ARS" />
    <Quantity value={3} unit="un" />
    <Metric label="Cobrado" value="1500,00 ARS" tone="positive" />
    <DetailGroup title="Datos" items={[{ label: "Cliente", value: "Ana Pérez" }, { label: "Estado", value: "Confirmado" }]} />
    <Timeline events={[{ time: "10:00", label: "Confirmada", status: "positive" }, { time: "10:05", label: "Llegada registrada" }]} />
    <Media alt="Trabajo publicado" />

    <button type="button" onClick={() => setSheet(true)}>Abrir sheet</button>
    {sheet && <BottomSheet open labelId="sheet-title" onClose={() => setSheet(false)}>
      <h2 id="sheet-title" tabIndex={-1}>Hoja de prueba</h2>
      <button type="button" onClick={() => setSheet(false)}>Cerrar sheet</button>
    </BottomSheet>}

    <DatePicker label="Fecha" value={date} onChange={setDate} />
    <TimeSlot time="11:00" selected={time === "11:00"} available onSelect={setTime} />
    <p data-testid="slot-state">{time}</p>
    <AgendaRow time="11:00" customer="Ana Pérez" service="Corte clásico" status="CONFIRMED" />

    <PaymentSummary items={[{ label: "Corte", amount: 1500 }]} total={1500} currency="ARS" />
    <PaymentMethodSelector label="Medio de pago" value={payment} onChange={setPayment}
      options={[{ id: "cash", label: "Efectivo" }, { id: "transfer", label: "Transferencia" }]} />
    <p data-testid="payment-state">{payment ?? "none"}</p>

    <LoadingState label="Cargando jornada…" />
    <BookingTicket customer="Ana Pérez" service="Corte clásico" professional="Santiago" date="2026-12-08" time="11:00" status="Confirmada" />

    <WorkGallery works={[{ id: "w1", title: "Corte degradado" }]} onSelect={() => {}} />
    <BookingStep step={1} total={5} label="Servicio" completed={false} active />
    <BookingReview items={[{ label: "Servicio", value: "Corte clásico" }]} onEdit={() => {}} />
    <CommercialSection title="Servicios" subtitle="Oferta publicada"><p>Contenido</p></CommercialSection>
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
