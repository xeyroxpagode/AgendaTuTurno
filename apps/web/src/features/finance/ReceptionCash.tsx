"use client";

import { ChevronRight, Plus, Receipt, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { safeReturnTo } from "@/lib/return-to";
import { Button, ErrorState, Field, LoadingState, PendingState, RecoveryState, StatusPill, SuccessState, UnknownState } from "@youngkingz/ui";
import { ModalSurface, QuantityStepper } from "@youngkingz/ui/interaction";
import { useStaffAccess } from "@/components/AppShell";
import { loadInventory, type InventorySnapshot } from "@/features/inventory/api";
import { listAttendances, type AttendanceSummary } from "@/features/attendance/api";
import { financeApi, formatARS, parseARS, readFinancePages, releaseCheckoutAttempt, type CashSnapshot, type SaleView } from "./api";
import { CheckoutPanel } from "./CheckoutPanel";
import { CashDetail } from "./CashDetail";
import { pendingCheckoutAttempts, useDurableOperation, type ResumableCheckout } from "./useDurableOperation";
import "./reception-cash.css";

type Task = "open" | "expense" | "income" | "close" | "sale" | "checkout" | "history";
type Session = Awaited<ReturnType<typeof financeApi.cashSessions>>[number];
type Data = { sessions: Session[]; sales: SaleView[]; incidents: Awaited<ReturnType<typeof financeApi.checkouts>>; attendances: AttendanceSummary[]; cashAvailable: boolean; pendingAvailable: boolean; incidentsAvailable: boolean };
const emptyCapabilities: readonly string[] = [];
const incidentOrder = ["PENDING", "UNKNOWN", "DELIVERY_PENDING"];
const saleOrder = (sale: SaleView) => Number(sale.status === "CONFIRMED") * 2 + Number(sale.balance === "PARTIAL");

function TaskSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <ModalSurface labelId="cash-task-title" initialFocus="#cash-task-title" className="reception-cash-task yk-sheet" onDismiss={onClose}>
    <header><h2 id="cash-task-title" tabIndex={-1}>{title}</h2><button type="button" className="store-icon" aria-label="Cerrar operación de caja" onClick={onClose}><X size={20} /></button></header>{children}
  </ModalSurface>;
}

/** CajaSurface del prototipo Reception, conectada a H05 sin fusionar sus hechos. */
export function ReceptionCash() {
  const access = useStaffAccess();
  const searchParams = useSearchParams();
  // Retorno validado al origen que pidió abrir caja (p. ej. un cobro pendiente).
  const returnTo = safeReturnTo(searchParams.get("returnTo"), "STAFF", "");
  const capabilities = access?.context.capabilities ?? emptyCapabilities;
  const can = useCallback((capability: string) => capabilities.includes(capability), [capabilities]);
  const [scopedData, setData] = useState<{ scope: string; data: Data }>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const [activeId, setActiveId] = useState("");
  const [saleId, setSaleId] = useState("");
  const [attendanceId, setAttendanceId] = useState("");
  const [snapshot, setSnapshot] = useState<CashSnapshot>();
  const [snapshotError, setSnapshotError] = useState("");
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [pendingOperation, setPendingOperation] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [resumable, setResumable] = useState<ResumableCheckout[]>([]);
  const [resumableSales, setResumableSales] = useState<Record<string, { label: string; totalMinor: number }>>({});
  const scope = `${access?.context.businessId}:${access?.context.roleAssignmentId}`;
  const data = scopedData?.scope === scope ? scopedData.data : undefined;

  const load = useCallback(async (signal: AbortSignal) => {
    setError("");
    try {
      const settled = await Promise.allSettled([
        can("cash.open") || can("cash.close") ? readFinancePages((cursor) => financeApi.cashSessions({ status: "OPEN", limit: 100, ...cursor }, signal), (item) => ({ before: item.openedAt, beforeId: item.cashSessionId })) : Promise.resolve(null),
        can("sales.create") ? readFinancePages((cursor) => financeApi.sales({ queue: "COLLECTION", ...cursor }, signal), (item) => ({ before: item.createdAt, beforeId: item.id })) : Promise.resolve([]),
        can("checkout.create") ? readFinancePages((cursor) => financeApi.checkouts({ queue: "FOLLOW_UP", ...cursor }, signal), (item) => ({ before: item.createdAt, beforeId: item.id })) : Promise.resolve([]),
        can("attendance.read") || can("attendance.read.all") ? readFinancePages(async (cursor) => (await listAttendances({ unbilled: true, limit: 100, ...cursor }, signal)).items, (item) => ({ before: item.startedAt, beforeId: item.id })) : Promise.resolve([]),
      ]);
      if (signal.aborted) return;
      const [cashResult, salesResult, incidentsResult, attendanceResult] = settled;
      const sessions = cashResult.status === "fulfilled" ? cashResult.value ?? [] : [];
      const sales = salesResult.status === "fulfilled" ? salesResult.value.sort((left, right) => saleOrder(left) - saleOrder(right)) : [];
      const incidents = incidentsResult.status === "fulfilled" ? incidentsResult.value.sort((left, right) => incidentOrder.indexOf(left.status) - incidentOrder.indexOf(right.status)) : [];
      const attendances = attendanceResult.status === "fulfilled" ? attendanceResult.value : [];
      setData({ scope, data: { sessions, sales, incidents, attendances, cashAvailable: cashResult.status === "fulfilled" && cashResult.value !== null,
        pendingAvailable: can("sales.create") && (can("attendance.read") || can("attendance.read.all")) && salesResult.status === "fulfilled" && attendanceResult.status === "fulfilled", incidentsAvailable: can("checkout.create") && incidentsResult.status === "fulfilled" } });
      if (settled.some((item) => item.status === "rejected")) setError("Una parte de la jornada no pudo consultarse. Las operaciones disponibles siguen accesibles.");
      setActiveId((current) => sessions.some((item) => item.cashSessionId === current && item.status === "OPEN") ? current : sessions.find((item) => item.status === "OPEN")?.cashSessionId ?? "");
    } catch { if (!signal.aborted) setError("No pudimos consultar la caja y sus pendientes."); }
  }, [can, scope]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);
  useEffect(() => {
    if (!access?.context || !can("checkout.create")) { setResumable([]); setResumableSales({}); return; }
    const attempts = pendingCheckoutAttempts(scope);
    setResumable(attempts);
    let active = true;
    void Promise.allSettled(attempts.map((item) => financeApi.sale(item.saleId))).then((results) => {
      if (!active) return;
      const labels: Record<string, { label: string; totalMinor: number }> = {};
      results.forEach((result, index) => {
        if (result.status !== "fulfilled") return;
        const sale = result.value;
        labels[attempts[index]!.saleId] = { label: sale.lines.map((line) => line.name).join(" + ") || "Cobro pendiente", totalMinor: sale.totalMinor };
      });
      setResumableSales(labels);
    });
    return () => { active = false; };
  }, [access, can, revision, scope]);
  useEffect(() => {
    setSnapshot(undefined); setSnapshotError("");
    if (!activeId) return;
    let active = true;
    void financeApi.cashSnapshot(activeId).then((value) => { if (active) setSnapshot(value); }, () => { if (active) setSnapshotError("No pudimos consultar los movimientos."); });
    return () => { active = false; };
  }, [activeId, revision]);

  const current = data?.sessions.find((session) => session.cashSessionId === activeId && session.status === "OPEN");
  const open = data?.sessions.filter((session) => session.status === "OPEN") ?? [];
  const pendingSales = data?.sales.filter((sale) => sale.status !== "CANCELLED" && sale.balance !== "SETTLED") ?? [];
  const pendingAttendances = data?.attendances ?? [];
  const incidents = data?.incidents.filter((item) => ["UNKNOWN", "DELIVERY_PENDING", "PENDING"].includes(item.status)) ?? [];
  function closeTask() {
    if (dirty) setConfirmClose(true);
    else { setTask(null); setPendingOperation(null); setRevision((value) => value + 1); }
  }
  function changed(text: string) { setDirty(false); setTask(null); setMessage(text); setRevision((value) => value + 1); }
  async function checkPending() {
    if (!pendingOperation || reading) return;
    setReading(true);
    try {
      const operation = await financeApi.operationStatus(pendingOperation);
      if (operation.status === "SUCCEEDED" || operation.status === "FAILED") {
        releaseCheckoutAttempt(`${access?.context.businessId}:${access?.context.roleAssignmentId}`, pendingOperation);
        setPendingOperation(null);
        if (operation.status === "SUCCEEDED") changed("La operación quedó registrada. Revisá su resultado en la caja.");
        else { setError("La operación no se completó. Revisá los datos antes de repetirla."); setRevision((value) => value + 1); }
      } else setError("La operación sigue pendiente. No se registró un segundo intento.");
    } catch { setError("Todavía no pudimos comprobar la operación. No repitas el cobro."); }
    finally { setReading(false); }
  }

  return <section className="reception-cash" data-testid="reception-root-caja">
    <header className="reception-cash-heading"><h1>Caja</h1>
      {returnTo && <Link className="button ghost" href={returnTo}>Volver al cobro pendiente</Link>}
      {open.length > 1 && <Field label="Caja activa"><select value={activeId} onChange={(event) => setActiveId(event.target.value)}>{open.map((session) => <option key={session.cashSessionId} value={session.cashSessionId}>{session.cashboxName}</option>)}</select></Field>}
    </header>
    {error && <ErrorState title="Error de caja" message={error} onRetry={() => setRevision((value) => value + 1)} />}
    {message && <SuccessState title="Operación registrada" message={message} />}
    {!data ? !error && <LoadingState label="Consultando caja…" /> : (
      <div>
        <div className="reception-cash-columns"><div>
          <div className="reception-cash-state"><span><strong>{current ? "Caja abierta" : data.cashAvailable ? "Caja cerrada" : "Estado de caja sin consultar"}</strong><small>{current ? current.cashboxName : data.cashAvailable ? "Sin sesión abierta" : can("cash.open") || can("cash.close") ? "Actualizá la consulta" : "Tu función no tiene acceso de consulta de caja"}</small></span><StatusPill tone={current ? "positive" : "neutral"}>{current ? "Abierta" : data.cashAvailable ? "Cerrada" : "Sin lectura"}</StatusPill></div>
          <dl className="reception-cash-summary"><div><dt>Fondo inicial</dt><dd>{current ? formatARS(current.openingAmountMinor) : data.cashAvailable ? "Sin registrar" : "Sin consultar"}</dd></div><div><dt>Esperado en caja</dt><dd>{current ? formatARS(current.currentExpectedMinor) : data.cashAvailable ? "Sin registrar" : "Sin consultar"}</dd></div></dl>
          <div className="reception-cash-actions">
            {can("sales.create") && <Button onClick={() => { setSaleId(""); setAttendanceId(""); setTask("sale"); }}><Plus size={18} />Nueva venta</Button>}
            {!current && can("cash.open") && <Button variant={can("sales.create") ? "secondary" : "primary"} onClick={() => setTask("open")}><Wallet size={17} />Abrir caja</Button>}
            {current && <div>{can("cash.movement.create") && <Button variant="secondary" onClick={() => setTask("expense")}><Receipt size={17} />Registrar egreso</Button>}{can("cash.close") && <Button variant="secondary" onClick={() => setTask("close")}><Wallet size={17} />Arqueo y cierre</Button>}</div>}
          </div>
          {resumable.length > 0 && <section className="reception-cash-section"><h2>Cobros por retomar<span>{resumable.length}</span></h2><ul className="reception-cash-pending">{resumable.map((item, index) => {
            const known = resumableSales[item.saleId];
            return <li key={item.saleId}><button type="button" onClick={() => { setAttendanceId(""); setSaleId(item.saleId); setTask("checkout"); }}>
              <span><strong>{known?.label ?? `Cobro pendiente ${index + 1}`}</strong><small>Intento guardado · sin segundo cobro</small></span><b>{known ? formatARS(known.totalMinor) : "—"}</b><ChevronRight size={17} /></button></li>;
          })}</ul></section>}
          <section className="reception-cash-section"><h2>Pendientes de cobrar<span>{data.pendingAvailable ? pendingSales.length + pendingAttendances.length : "—"}</span></h2>
            {pendingSales.length ? <ul className="reception-cash-pending">{pendingSales.map((sale) => <li key={sale.id}><button type="button" onClick={() => { setSaleId(sale.id); setTask(sale.status === "DRAFT" ? "sale" : "checkout"); }}>
              <span><strong>{sale.attendanceName ?? (sale.lines.map((line) => line.name).join(" · ") || "Venta")}</strong><small>{sale.status === "DRAFT" ? "Revisar venta" : sale.balance === "PARTIAL" ? "Cobro parcial" : "Preparar cobro"}</small></span><b>{formatARS(sale.totalMinor - sale.settledMinor)}</b><ChevronRight size={17} /></button></li>)}</ul>
              : null}
            {pendingAttendances.length > 0 && <ul className="reception-cash-pending">{pendingAttendances.map((attendance) => <li key={attendance.id}><button type="button" onClick={() => { setSaleId(""); setAttendanceId(attendance.id); setTask("sale"); }}><span><strong>{attendance.contact.name ?? "Atención realizada"}</strong><small>{attendance.servicesPerformed.map((item) => item.name).join(" · ")}</small></span><b>Preparar cobro</b><ChevronRight size={17} /></button></li>)}</ul>}
            {!data.pendingAvailable && <PendingState title="Pendientes de cobro" message="No pudimos comprobar todos los pendientes." />}
            {data.pendingAvailable && pendingAttendances.length === 0 && pendingSales.length === 0 && <p className="reception-cash-empty">Sin ventas pendientes de cobro.</p>}
          </section>
          {!data.incidentsAvailable && <PendingState title="Incidencias de cobro" message="No pudimos comprobar las incidencias de cobro." />}
          {incidents.length > 0 && <section className="reception-cash-section"><h2>Requiere atención<span>{incidents.length}</span></h2>{incidents.map((item) => <button key={item.id} className="reception-cash-incident" type="button" onClick={() => { sessionStorage.setItem("yk-h05-last-attempt", item.operationId); window.location.assign("/cobro-incierto"); }}><span>{item.status === "DELIVERY_PENDING" ? "Entrega pendiente" : "Cobro por verificar"}</span><strong>{formatARS(item.totalMinor)}</strong><ChevronRight size={17} /></button>)}</section>}
        </div><section className="reception-cash-section reception-cash-movements"><h2>Movimientos</h2>
          {snapshotError ? <ErrorState title="No se pudieron consultar los movimientos" message={snapshotError} /> : current && !snapshot ? <LoadingState label="Consultando movimientos…" /> : <ul>{snapshot?.movements.map((movement) => <li key={movement.id}><span><strong>{movement.reason || ({ INCOME: "Ingreso", EXPENSE: "Egreso", CHANGE: "Vuelto", SALE_CASH: "Cobro en efectivo" } as Record<string, string>)[movement.type] || "Movimiento"}</strong><small>{new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit" }).format(new Date(movement.createdAt))}</small></span><b>{formatARS(["INCOME", "SALE_CASH"].includes(movement.type) ? movement.amountMinor : -movement.amountMinor)}</b></li>)}</ul>}
          {!data.cashAvailable && <p className="reception-cash-empty">Movimientos sin consultar.</p>}
          {data.cashAvailable && !snapshotError && (!current || snapshot?.movements.length === 0) && <p className="reception-cash-empty">Sin movimientos en la sesión.</p>}
          {(can("cash.open") || can("cash.close")) && <Button variant="ghost" onClick={() => setTask("history")}>Ver sesiones anteriores</Button>}
        </section></div>
        <details className="reception-cash-more"><summary>Más operaciones</summary><nav>{current && can("cash.open") && <Button variant="ghost" onClick={() => setTask("open")}>Abrir otra caja</Button>}{current && can("cash.movement.create") && <Button variant="ghost" onClick={() => setTask("income")}>Registrar ingreso de efectivo</Button>}{can("sales.create") && <Link href="/ventas">Ventas registradas</Link>}{can("checkout.create") && <Link href="/cobro">Cobros registrados</Link>}{(can("obligations.manage") || can("obligations.pay")) && <Link href="/finanzas">Obligaciones</Link>}{(can("corrections.create") || can("money.refund")) && <Link href="/correcciones">Correcciones y devoluciones</Link>}</nav></details>
      </div>
    )}
    {task && <TaskSheet title={({ open: "Abrir caja", expense: "Registrar egreso", income: "Registrar ingreso de efectivo", close: "Arqueo y cierre", sale: saleId ? "Revisar venta" : "Nueva venta", checkout: "Preparar cobro", history: "Sesiones anteriores" })[task]} onClose={closeTask}>
      {confirmClose && <div className="stack"><p>¿Salir de la operación sin confirmar?</p><Button autoFocus onClick={() => setConfirmClose(false)}>Seguir trabajando</Button><Button variant="ghost" onClick={() => { setConfirmClose(false); setDirty(false); setTask(null); setRevision((value) => value + 1); }}>Salir sin confirmar</Button></div>}
        <div hidden={confirmClose}>
          {error && <ErrorState title="Error de operación" message={error} />}
          {["open", "expense", "income", "close"].includes(task) && <CashOperation task={task as "open" | "expense" | "income" | "close"} session={current} scope={`${access?.context.businessId}:${access?.context.roleAssignmentId}`} onChanged={changed} onDirty={setDirty} />}
          {task === "sale" && <ReceptionSale initialSale={data?.sales.find((sale) => sale.id === saleId)} attendance={data?.attendances.find((item) => item.id === attendanceId)} onChanged={(sale) => { setDirty(false); setSaleId(sale.id); setTask("checkout"); setRevision((value) => value + 1); }} scope={`${access?.context.businessId}:${access?.context.roleAssignmentId}`} onDirty={setDirty} canConfirm={can("sales.confirm")} />}
          {task === "checkout" && (
            <div>
              <CheckoutPanel initialSaleId={saleId} focused can={can} onChange={changed} onError={(cause) => setError(cause instanceof Error ? cause.message : "No pudimos completar el cobro.")} onUnconfirmed={(id, text) => { setPendingOperation(id); setError(text); }} onConsult={(id) => setPendingOperation(id)} dirty={setDirty} token={revision} />
              {pendingOperation && <UnknownState title="Cobro por verificar" message="Hay un resultado por comprobar. No se enviará un nuevo cobro." onCheck={() => void checkPending()} />}
              {pendingOperation && <RecoveryState title="Intento no recibido por el servidor" message="Podés reenviar exactamente el mismo intento, sin crear una segunda identidad." onRecover={() => { sessionStorage.setItem("yk-h05-last-attempt", pendingOperation); window.location.assign("/cobro-incierto"); }} />}
            </div>
          )}
          {task === "history" && <CashHistory />}
        </div>
    </TaskSheet>}
  </section>;
}

function CashHistory() {
  const [sessions, setSessions] = useState<Session[]>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setFailed(false);
    void readFinancePages((cursor) => financeApi.cashSessions({ status: "CLOSED", limit: 100, ...cursor }), (item) => ({ before: item.openedAt, beforeId: item.cashSessionId })).then(
      (items) => { if (active) setSessions(items); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [retry]);
  return <div>
    {failed ? <ErrorState title="No se pudieron consultar las sesiones anteriores" onRetry={() => setRetry((value) => value + 1)} />
      : (!sessions ? <LoadingState label="Consultando sesiones anteriores…" />
        : (sessions.length === 0 ? <p>No hay sesiones cerradas.</p>
          : sessions.map((session) => <div className="reception-cash-history-row" key={session.cashSessionId}><strong>{session.cashboxName}</strong><span>{new Date(session.closedAt!).toLocaleDateString("es-AR")}</span><span>{session.differenceMinor === null ? "Diferencia sin informar" : session.differenceMinor === 0 ? "Sin diferencia" : "Diferencia: " + formatARS(session.differenceMinor)}</span><Button variant="secondary" onClick={() => setDetailId(session.cashSessionId)}>Ver sesión</Button></div>)))}
    {detailId && <CashDetail id={detailId} onDismiss={() => setDetailId(null)} />}
  </div>;
}

function CashOperation({ task, session, scope, onChanged, onDirty }: {
  task: "open" | "expense" | "income" | "close"; session?: Session; scope: string; onChanged: (message: string) => void; onDirty: (dirty: boolean) => void;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [cashboxName, setCashboxName] = useState("");
  const key = `${scope}:reception-cash:${task}:${session?.cashSessionId ?? "default"}`;
  const operation = useDurableOperation<CashSnapshot>(key);
  const { busy, error, locked } = operation;
  useEffect(() => {
    const body = operation.request?.body as { openingAmountMinor?: number; amountMinor?: number; countedAmountMinor?: number; reason?: string; cashboxName?: string } | undefined;
    if (!body) return;
    const value = body.openingAmountMinor ?? body.amountMinor ?? body.countedAmountMinor;
    if (typeof value === "number") setAmount(String(value / 100));
    setReason(body.reason ?? ""); setCashboxName(body.cashboxName ?? "");
  }, [operation.request]);
  const minor = parseARS(amount);
  const difference = task === "close" && minor !== null && session ? minor - session.currentExpectedMinor : null;
  const movement = task === "expense" || task === "income";
  const needsReason = movement || (task === "close" && (minor === 0 || difference !== 0));
  async function submit() {
    if (minor === null || locked) return;
    const result = task === "open" ? await operation.run({ path: "/v1/cash/sessions", method: "POST", body: { openingAmountMinor: minor, cashboxName: cashboxName.trim() || undefined } })
      : session ? await operation.run({ path: movement ? "/v1/cash/movements" : `/v1/cash/sessions/${session.cashSessionId}/close`, method: movement ? "POST" : "PATCH", body: movement ? { cashSessionId: session.cashSessionId, type: task === "expense" ? "EXPENSE" : "INCOME", amountMinor: minor, reason: reason.trim() } : { countedAmountMinor: minor, expectedRevision: session.revision, reason: reason.trim() || undefined } }) : undefined;
    if (result) onChanged(task === "open" ? "Caja abierta." : task === "expense" ? "Egreso registrado." : task === "income" ? "Ingreso registrado." : "Caja cerrada.");
  }
  async function recover(replay = false) {
    const result = await (replay ? operation.replay() : operation.recover());
    if (result) onChanged("Operación de caja registrada.");
  }
  return <div className="reception-cash-operation">
    {session && <p className="muted">{session.cashboxName}</p>}
    <Field label={task === "open" ? "Fondo inicial (ARS)" : movement ? "Importe (ARS)" : "Efectivo contado (ARS)"} inputMode="decimal" value={amount} disabled={locked} onChange={(event) => { setAmount(event.target.value); onDirty(true); }} />
    {task === "open" && <details><summary>Más detalles</summary><Field label="Nombre de caja" value={cashboxName} disabled={locked} onChange={(event) => { setCashboxName(event.target.value); onDirty(true); }} /></details>}
    {movement && <Field label="Concepto" value={reason} disabled={locked} onChange={(event) => { setReason(event.target.value); onDirty(true); }} />}
    {task === "close" && <><dl className="reception-cash-summary"><div><dt>Efectivo esperado</dt><dd>{formatARS(session?.currentExpectedMinor)}</dd></div><div><dt>Diferencia</dt><dd>{difference === null ? "—" : formatARS(difference)}</dd></div></dl>
      <Field label={needsReason ? "Motivo de la diferencia" : "Nota (opcional)"} value={reason} disabled={locked} onChange={(event) => { setReason(event.target.value); onDirty(true); }} /><p className="muted">El cierre conserva el conteo declarado y cualquier diferencia. No modifica ventas ni cobros.</p></>}
    {error && <ErrorState title="Error de operación de caja" message={error} />}
    {locked ? <>
      <UnknownState title="Resultado de operación de caja incierto" message="Consultá el resultado antes de repetir la operación para evitar duplicados." onCheck={() => void recover()} />
      {operation.state === "not-received" && <RecoveryState title="Intento no recibido por el servidor" message="Podés reenviar exactamente el mismo intento, sin crear una segunda identidad." onRecover={() => void recover(true)} />}
    </> : <Button loading={busy} disabled={minor === null || (movement && minor <= 0) || (needsReason && reason.trim().length < 3)} onClick={() => void submit()}>{task === "open" ? "Confirmar apertura" : task === "expense" ? "Registrar egreso" : task === "income" ? "Registrar ingreso" : "Confirmar cierre"}</Button>}
  </div>;
}

export function ReceptionSale({ initialSale, attendance, scope, onChanged, onDirty, canConfirm, attemptSuffix }: {
  initialSale?: SaleView; attendance?: AttendanceSummary; scope: string; onChanged: (sale: SaleView) => void; onDirty: (dirty: boolean) => void; canConfirm: boolean;
  attemptSuffix?: string;
}) {
  const [inventory, setInventory] = useState<InventorySnapshot>();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [location, setLocation] = useState("");
  const [query, setQuery] = useState("");
  const [sale, setSale] = useState(initialSale);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [intentApplied, setIntentApplied] = useState(false);
  const pending = useRef(false);
  const key = `${scope}:reception-sale${attemptSuffix ? `:${attemptSuffix}` : ""}`;
  const operation = useDurableOperation<SaleView>(key);
  const busy = working || operation.busy;
  const locked = working || operation.locked;
  useEffect(() => {
    let active = true;
    void loadInventory().then((value) => { if (active) { setInventory(value); setLocation(value.locations.filter((item) => item.active)[0]?.id ?? ""); } }, () => { if (active) setError("No pudimos consultar los productos."); });
    return () => { active = false; };
  }, [key]);
  useEffect(() => {
    const reservationId = attendance?.reservationId ?? initialSale?.attendanceId;
    if (!reservationId || sale) return;
    try {
      const raw = sessionStorage.getItem(`ykz-booking-products:${scope.split(":")[0]}:${reservationId}`);
      const saved = raw ? JSON.parse(raw) as unknown : null;
      if (!Array.isArray(saved)) return;
      const lines = saved.filter((item): item is { sku: string; quantity: number } => Boolean(item) && typeof item === "object" && typeof (item as { sku?: unknown }).sku === "string" && Number.isInteger((item as { quantity?: unknown }).quantity) && Number((item as { quantity?: unknown }).quantity) > 0);
      if (!lines.length) return;
      setQuantities((current) => ({ ...current, ...Object.fromEntries(lines.map((item) => [item.sku, item.quantity])) }));
      setIntentApplied(true);
    } catch { /* Un borrador corrupto no habilita una venta. */ }
  }, [attendance?.reservationId, initialSale?.attendanceId, scope, sale]);
  const products = inventory?.items.filter((item) => item.active && item.use !== "INTERNAL" && item.priceMinor !== null) ?? [];
  const selected = products.filter((item) => (quantities[item.sku] ?? 0) > 0);
  const total = sale?.totalMinor ?? (attendance?.servicesPerformed.reduce((sum, item) => sum + (item.priceMinor ?? 0), 0) ?? 0) + selected.reduce((sum, item) => sum + item.priceMinor! * quantities[item.sku], 0);
  async function confirm() {
    if (pending.current || operation.locked) return;
    pending.current = true; setWorking(true); setError("");
    try {
      let current = sale;
      if (!current) {
        const result = await operation.run({ path: "/v1/sales", method: "POST", body: { attendanceId: attendance?.id, lines: selected.map((item) => ({ kind: "PRODUCT", sku: item.sku, name: item.name, locationId: location, quantity: quantities[item.sku], unitPriceMinor: item.priceMinor, discountMinor: 0 })) } });
        if (!result) return;
        current = result; setSale(current);
      }
      if (!canConfirm) { setError("La venta quedó en borrador. Falta una confirmación autorizada antes de cobrar."); return; }
      const confirmed = await operation.run({ path: `/v1/sales/${current.id}/confirm`, method: "POST", body: { expectedRevision: current.revision, acceptPriceChanges: false } });
      if (confirmed) onChanged(confirmed);
    } finally { pending.current = false; setWorking(false); }
  }
  async function recover(replay = false) {
    const result = await (replay ? operation.replay() : operation.recover());
    if (!result?.id) return;
    setSale(result);
    if (result.status === "CONFIRMED") onChanged(result);
  }
  return <div className="reception-sale-composer">
    {attendance && !sale && <><p><strong>{attendance.contact.name ?? "Atención realizada"}</strong></p><ul className="reception-sale-review">{attendance.servicesPerformed.map((item, index) => <li key={index}><span>{item.name}</span><strong>{formatARS(item.priceMinor)}</strong></li>)}</ul></>}
    {sale ? <ul className="reception-sale-review">{sale.lines.map((line, index) => <li key={index}><span>{line.quantity} × {line.name}</span><strong>{formatARS(line.lineTotalMinor)}</strong></li>)}</ul>
      : <>
        {intentApplied && <p className="muted">Productos intención de esta sesión precargados. Revisá las cantidades antes de confirmar.</p>}
        <Field label="Buscar producto" type="search" value={query} disabled={locked} onChange={(event) => setQuery(event.target.value)} />
        {!inventory && !error && <LoadingState label="Consultando productos…" />}
        {products.filter((item) => item.name.toLocaleLowerCase("es-AR").includes(query.toLocaleLowerCase("es-AR"))).map((item) => <div className="reception-sale-product" key={item.sku}><span><strong>{item.name}</strong><small>{formatARS(item.priceMinor)}</small></span><QuantityStepper label={item.name} value={quantities[item.sku] ?? 0} disabled={locked} onChange={(value) => { setQuantities((current) => ({ ...current, [item.sku]: value })); onDirty(true); }} /></div>)}
        {inventory && inventory.locations.filter((item) => item.active).length > 1 && <details><summary>Ubicación de entrega</summary><Field label="Ubicación"><select value={location} disabled={locked} onChange={(event) => setLocation(event.target.value)}>{inventory.locations.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field></details>}
      </>}
    <div className="reception-sale-total"><span>Total</span><strong>{formatARS(total)}</strong></div>
    <p className="muted">Confirmar la venta no cobra ni entrega productos. El cobro se revisa a continuación.</p>
    {(error || operation.error) && <ErrorState title="Error de operación" message={error || operation.error} />}
    {operation.locked ? <><Button loading={busy} disabled={!operation.request} onClick={() => void recover()}>Comprobar venta original</Button>{operation.state === "not-received" && <Button variant="secondary" onClick={() => void recover(true)}>Reenviar venta original</Button>}</> : <Button loading={busy} disabled={(!sale && !attendance && (!selected.length || !location)) || (Boolean(sale) && !canConfirm)} onClick={() => void confirm()}>Confirmar venta</Button>}
  </div>;
}
