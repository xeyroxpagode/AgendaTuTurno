import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { SegmentedControl, useViewTransition } from "../../../packages/ui/src/index";
import { ModalSurface } from "../../../packages/ui/src/interaction";

// Harness aislado: prueba los exports productivos, no certifica integración API/DB.
function Fixture() {
  const [value, setValue] = useState("products");
  const [removed, setRemoved] = useState(false);
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState(false);
  const [tab, setTab] = useState("attention");
  const [manual, setManual] = useState(false);
  const [reject, setReject] = useState(false);
  const [empty, setEmpty] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useViewTransition(panel, tab, ["attention", "activity"]);
  const options = [
    ...(!removed ? [{ value: "products", label: "Productos" }] : []),
    { value: "disabled", label: "No disponible", disabled: true },
    { value: "supplies", label: "Insumos" },
  ];
  return <main style={{ padding: 16 }}>
    <h1>Fixture CES · sin backend</h1>
    <SegmentedControl options={empty ? [] : options} value={value} onValueChange={reject ? () => {} : setValue} label="Existencias" />
    <p data-testid="value">{value}</p>
    <button type="button" onClick={() => setRemoved(!removed)}>Alternar opción</button>
    <button type="button" onClick={() => setReject(!reject)}>Rechazar cambios</button>
    <button type="button" onClick={() => setEmpty(!empty)}>Vaciar opciones</button>
    <button type="button" onClick={() => setManual(!manual)}>Activación manual</button>
    <SegmentedControl mode="tabs" activation={manual ? "manual" : "automatic"} label="Paneles" value={tab} onValueChange={setTab}
      options={[{ value: "attention", label: "Atención", panelId: "attention" }, { value: "activity", label: "Actividad", panelId: "activity" }]} />
    <div ref={panel} data-testid="panels">
      <section role="tabpanel" id="attention" aria-labelledby="attention-tab" hidden={tab !== "attention"} tabIndex={0}>
        <h2>Requiere atención</h2><input aria-label="Borrador conservado" />
      </section>
      <section role="tabpanel" id="activity" aria-labelledby="activity-tab" hidden={tab !== "activity"} tabIndex={0}><h2>Actividad de la jornada</h2></section>
    </div>
    <SegmentedControl label="Etiquetas extensas" value="last" onValueChange={() => {}} options={[
      { value: "first", label: "Primera opción con una etiqueta extensa y contexto" },
      { value: "last", label: "Última opción con una etiqueta extensa y contexto" },
    ]} />
    <button type="button" onClick={() => setOpen(true)}>Abrir superficie</button>
    {open && <ModalSurface labelId="surface-title" className="yk-sheet" onDismiss={() => setOpen(false)}>
      <h2 id="surface-title" tabIndex={-1}>Superficie temporal</h2>
      <button type="button" onClick={() => setNested(true)}>Abrir anidada</button>
      <button type="button" onClick={() => setOpen(false)}>Cerrar superficie</button>
      {nested && <ModalSurface labelId="nested-title" className="yk-sheet" onDismiss={() => setNested(false)}>
        <h2 id="nested-title">Superficie anidada</h2>
        <button type="button" onClick={() => setNested(false)}>Cerrar anidada</button>
        <button type="button" onClick={() => { setOpen(false); setNested(false); }}>Desmontar ambas</button>
      </ModalSurface>}
    </ModalSurface>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
