"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { Metric, Quantity, SegmentedControl, useViewTransition } from "@youngkingz/ui";
import { BlockView } from "./BlockView";
import { InterventionCards, type LinkBuilder } from "./shared";
import type { Block, Intervention, MoneyBlockData, OwnerSummaryResponse, ShiftsBlockData } from "./api";
import { formatCount, formatMinor } from "./format";

/**
 * C02 · Resumen del Dueño.
 *
 * Reconstruye la lectura aprobada: contexto temporal (en ReportingWorkspace),
 * aviso con cantidad, importe protagonista, jornada y asuntos. Los estados H09
 * permanecen en el renderizador único; el desglose técnico queda bajo
 * divulgación, sin repetirlo dentro de cada tarjeta.
 */
export function SummaryBlocks({
  summary,
  link,
  failureBlock,
  onRetry,
}: {
  summary: OwnerSummaryResponse | null;
  link: LinkBuilder;
  failureBlock: <T>() => Block<T> | undefined;
  onRetry: () => void;
}) {
  const timezone = summary?.businessTimezone;
  const collected = summary?.collectedToday ?? failureBlock<MoneyBlockData>();
  const shifts = summary?.shiftsToday ?? failureBlock<ShiftsBlockData>();
  const attention = summary?.requiresAttention ?? failureBlock<Intervention[]>();
  const attentionCount = attention && (attention.state === "SUCCESS" || attention.state === "ZERO")
    ? attention.data?.length ?? 0
    : null;
  const [perspective, setPerspective] = useState<"ATTENTION" | "ACTIVITY">("ATTENTION");
  const panelId = useId();
  const panels = useRef<HTMLDivElement>(null);
  useViewTransition(panels, perspective, ["ATTENTION", "ACTIVITY"]);

  return (
    <div className="c02-summary">
      {!summary && !collected && <p className="report-live-date" role="status">Cargando resumen…</p>}

      {attentionCount !== null && attentionCount > 0 && (
        <button type="button" className="c02-attention-signal" onClick={() => {
          document.querySelector("[data-c02-summary-attention]")?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start",
          });
        }}>
          <AlertTriangle size={16} aria-hidden="true" />
          <span><strong>{formatCount(attentionCount)}</strong> {attentionCount === 1 ? "asunto requiere atención" : "asuntos requieren atención"}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}

      <div className="c02-summary-primary">
        <BlockView className="c02-summary-money" title="Cobrado" block={collected} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(data) => (
          <div className="c02-summary-body">
            <strong className="report-hero-amount">{formatMinor(data.totalMinor, data.currency, false)}</strong>
            {!data.currency && data.totalMinor !== null && <small>Moneda sin identificar</small>}
            <Link className="link-button" href={link("/resumen", { view: "COMERCIAL" })} prefetch={false}>Ver desglose comercial <ChevronRight size={15} aria-hidden="true" /></Link>
          </div>
        )} />

        <BlockView className="c02-summary-shifts" title="Turnos" block={shifts} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(data) => {
          const total = data.attended + data.confirmed + data.cancelled + data.noShow;
          const rows = [
            { label: "Finalizados", value: data.attended, href: link("/attendance", { status: "COMPLETED", view: "OPERATIVO" }) },
            { label: "En atención", value: null, href: link("/attendance", { status: "IN_PROGRESS", view: "OPERATIVO" }) },
            { label: "Pendientes", value: data.confirmed, href: link("/agenda", { status: "CONFIRMED", view: "OPERATIVO" }) },
            { label: "Ausentes", value: data.noShow, href: link("/agenda", { status: "NO_SHOW", view: "OPERATIVO" }) },
            { label: "Cancelados", value: data.cancelled, href: link("/agenda", { status: "CANCELLED", view: "OPERATIVO" }) },
          ];
          return (
            <div className="c02-summary-body">
              <Metric label="Turnos atendidos" value={`${formatCount(data.attended)}/${formatCount(total)}`} subtitle="atendidos hoy" tone="positive" />
              <Quantity value={total} unit="turnos" className="c02-turn-qty" />
              <div className="c02-turn-progress" role="progressbar" aria-label={`${data.attended} de ${total} turnos atendidos`}
                aria-valuemin={0} aria-valuemax={Math.max(total, 1)} aria-valuenow={data.attended}>
                <span style={{ width: `${total ? Math.min(100, (data.attended / total) * 100) : 0}%` }} />
              </div>
              <ul className="c02-turn-list">
                {rows.map((row) => <li key={row.label}>
                  <Link href={row.href} prefetch={false}><span>{row.label}</span><strong>{row.value === null ? "—" : formatCount(row.value)}</strong><ChevronRight size={15} aria-hidden="true" /></Link>
                </li>)}
              </ul>
              {data.courseSessions > 0 && <p className="muted">Sesiones de curso aparte: {formatCount(data.courseSessions)}.</p>}
              <div className="report-actions">
                <Link className="button secondary" href={link("/agenda")} prefetch={false}>Abrir agenda</Link>
                <Link className="button ghost" href={link("/attendance")} prefetch={false}>Ver atención real</Link>
              </div>
            </div>
          );
        }} />
      </div>

      <section className="c02-summary-attention-region" data-c02-summary-attention aria-label="Atención y actividad">
        <SegmentedControl
          mode="tabs"
          label="Perspectiva de actividad"
          value={perspective}
          onValueChange={(next) => setPerspective(next as typeof perspective)}
          options={[{ value: "ATTENTION", label: "Atención", panelId: `${panelId}-attention` }, { value: "ACTIVITY", label: "Actividad", panelId: `${panelId}-activity` }]}
        />
        <div ref={panels}>
          <div role="tabpanel" id={`${panelId}-attention`} aria-labelledby={`${panelId}-attention-tab`} hidden={perspective !== "ATTENTION"} tabIndex={0}>
            <BlockView className="c02-summary-attention" title="Requiere atención" block={attention} businessTimezone={timezone} onRetry={onRetry} discloseMetadata render={(items) => (
            <InterventionCards items={items} link={link} businessTimezone={timezone} />
            )} />
          </div>
          <div role="tabpanel" id={`${panelId}-activity`} aria-labelledby={`${panelId}-activity-tab`} hidden={perspective !== "ACTIVITY"} tabIndex={0}>
          <div className="c02-activity">
            <h2>Actividad</h2>
            <p className="muted">Historial operativo con carga progresiva y destinos autorizados.</p>
            <Link className="button secondary" href={link("/historial", { view: "HISTORIAL" })} prefetch={false}>Abrir historial</Link>
          </div>
          </div>
        </div>
      </section>
    </div>
  );
}
