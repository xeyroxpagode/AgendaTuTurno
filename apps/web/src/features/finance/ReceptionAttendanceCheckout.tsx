"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ErrorState, LoadingState, SuccessState, UnknownState } from "@youngkingz/ui";
import { getAttendance, type AttendanceSummary } from "@/features/attendance/api";
import { CheckoutPanel } from "./CheckoutPanel";
import { ReceptionSale } from "./ReceptionCash";
import { financeApi, type SaleView } from "./api";
import "./reception-cash.css";

type State = { kind: "loading" | "error" } | { kind: "ready"; attendance: AttendanceSummary; sale: SaleView | undefined };

export function ReceptionAttendanceCheckout({ attendanceId, scope, can, onDirty }: {
  attendanceId: string; scope: string; can: (capability: string) => boolean; onDirty: (dirty: boolean) => void;
}) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string }>();
  const [pendingOperation, setPendingOperation] = useState<string>();

  useEffect(() => {
    let current = true;
    setState({ kind: "loading" });
    void Promise.all([getAttendance(attendanceId), financeApi.sales({ attendanceId })]).then(([detail, sales]) => {
      if (current) setState({ kind: "ready", attendance: detail.attendance, sale: sales.find((sale) => sale.status !== "CANCELLED") });
    }, () => {
      if (current) setState({ kind: "error" });
    });
    return () => { current = false; };
  }, [attendanceId, revision]);

  const fail = (error: unknown) => setFeedback({ kind: "error", text: error instanceof Error ? error.message : "No pudimos completar el cobro." });

  if (state.kind === "loading") return <LoadingState label="Consultando venta y atención…" />;
  if (state.kind === "error") return <ErrorState title="No pudimos consultar el cobro" onRetry={() => setRevision((value) => value + 1)} />;
  if (state.kind !== "ready") return null;

  return <div className="reception-context-checkout">
    {feedback?.kind === "error" && <ErrorState title="No se pudo confirmar el cobro" message={feedback.text} />}
    {feedback?.kind === "success" && <SuccessState title={feedback.text} />}
    {state.sale?.status === "CONFIRMED" ? (
      <CheckoutPanel focused initialSaleId={state.sale.id} can={can} token={revision} dirty={onDirty}
        onError={fail} onUnconfirmed={(id, message) => { setPendingOperation(id); setFeedback({ kind: "error", text: message }); }}
        onConsult={setPendingOperation} onChange={(message) => { setPendingOperation(undefined); setFeedback({ kind: "success", text: message }); }} />
    ) : <ReceptionSale initialSale={state.sale} attendance={state.attendance} scope={scope} attemptSuffix={attendanceId} canConfirm={can("sales.confirm")} onDirty={onDirty}
      onChanged={(sale) => { onDirty(false); setFeedback(undefined); setState({ ...state, sale }); }} />}
    {pendingOperation && <>
      <UnknownState title="Cobro por verificar" message="Consultá el resultado del intento original." onCheck={async () => {
        try {
          const result = await financeApi.operationStatus(pendingOperation);
          if (result.status === "SUCCEEDED" || result.status === "FAILED") {
            setFeedback({ kind: result.status === "SUCCEEDED" ? "success" : "error", text: result.status === "SUCCEEDED" ? "El intento quedó registrado. Verificá el saldo de la venta." : "El intento no se completó." });
            setPendingOperation(undefined);
            setRevision((value) => value + 1);
          } else setFeedback({ kind: "error", text: "El intento sigue pendiente." });
        } catch (error) { fail(error); }
      }} />
      <Link className="button ghost" href="/cobro-incierto" onClick={() => sessionStorage.setItem("yk-h05-last-attempt", pendingOperation)}>Abrir el intento original</Link>
    </>}
  </div>;
}
