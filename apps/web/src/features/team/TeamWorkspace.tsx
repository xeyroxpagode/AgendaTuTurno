"use client";

import { useCallback,useEffect,useId,useMemo,useRef,useState,type RefObject } from "react";
import { Button, EmptyState, ErrorState, Field, LoadingState, SegmentedControl, StatusPill, SuccessState, Summary, useViewTransition } from "@youngkingz/ui";
import { ModalSurface } from "@youngkingz/ui/interaction";
import Link from "next/link";
import { ArrowLeft, CalendarClock, ChevronRight, Plus, Search, Settings2, X } from "lucide-react";
import { useStaffAccess } from "@/components/AppShell";
import { formatTodayLabel, getTeamSchedules, type ScheduleTeamSummaryItem } from "../schedules/api";
import { api,ApiError } from "@/lib/api/client";
import { roles,type RoleCode } from "@youngkingz/contracts";
import { EditMemberIdentity, MemberActivity, MemberEconomy } from "./MemberProfileDetails";
import "./team.css";

type Staff={id:string;revision:number;firstName:string;lastName?:string|null;phone?:string|null;email?:string|null;roles:RoleCode[];employmentStatus:string;accessStatus:string;isSelf:boolean;isLastOwner:boolean};
type RoleItem={id:string;role:RoleCode;effectiveAt:string};
type Grant={id:string;roleAssignmentId:string;capability:string;expiresAt?:string;revokedAt?:string};
type History={action?:string;role?:string;occurredAt?:string;createdAt?:string;effectiveAt?:string;revokedAt?:string;changes?:Record<string,unknown>;outcome?:string;actorAccountId?:string;actorName?:string|null;assignedByAccountId?:string;assignedByName?:string|null;revokedByAccountId?:string;revokedByName?:string|null;};
type Invitation={id:string;email:string;status:string;deliveryStatus:string;expiresAt:string;createdAt:string};
type Filter="CURRENT"|"PENDING"|"SUSPENDED"|"HISTORICAL"|"ALL";
type Lifecycle="suspend"|"reactivate"|"revoke"|"offboard"|"reonboard";

const roleName=(role:string)=>role==="OWNER"?"Dueño":role==="RECEPTIONIST"?"Recepción":"Barbero";
const accessName=(status:string)=>status==="ACTIVE"?"Acceso activo":status==="SUSPENDED"?"Acceso suspendido":status==="REVOKED"?"Acceso revocado":"Pendiente de activación";
const employmentName=(status:string)=>status==="ACTIVE"?"Activa":status==="INACTIVE"?"Relación finalizada":"Incorporación pendiente";
const tone=(status:string):"positive"|"warning"|"danger"|"neutral"=>status==="ACTIVE"?"positive":status.includes("PENDING")||status==="ONBOARDING"?"warning":status==="REVOKED"||status==="SUSPENDED"||status==="INACTIVE"?"danger":"neutral";
const capabilityName=(value:string)=>({"iam.staff.list":"Consultar equipo","iam.staff.read":"Consultar detalle","iam.staff.create":"Incorporar integrantes","iam.staff.update":"Editar datos","iam.invitations.issue":"Emitir invitaciónes","iam.invitations.reissue":"Reemitir invitaciones","iam.invitations.revoke":"Revocar invitaciones"}[value]??value);
const eventName=(item:History)=>item.action==="access.suspend"?"Se suspendió el acceso":item.action==="access.reactivate"?"Se reactivó el acceso":item.action==="access.revoke"?"Se revocó el acceso":item.action==="access.offboard"?"Se finalizó la relación laboral":item.action==="access.reonboard"?"Se inició una reincorporación":item.role?`${item.revokedAt?"Se retiró":"Se asignó"} el rol ${roleName(item.role)}`:"Cambio administrativo";

const noCapabilities: string[] = [];
const staffFilters: Record<Filter, string> = {
  CURRENT: "Actuales", PENDING: "Pendientes", SUSPENDED: "Suspendidos", HISTORICAL: "Históricos", ALL: "Todos",
};

function staffName(member: Staff) { return [member.firstName, member.lastName].filter(Boolean).join(" "); }
function StaffAvatar({ member }: { member: Staff }) {
  return <span className="team-avatar" aria-hidden="true">{`${member.firstName[0] ?? ""}${member.lastName?.[0] ?? ""}`.toLocaleUpperCase("es-AR")}</span>;
}

export function TeamWorkspace({ embedded = false }: { embedded?: boolean }) {
  const capabilities = useStaffAccess()?.context.capabilities ?? noCapabilities;
  const canReadSchedules = capabilities.includes("schedules.read");
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selected, setSelected] = useState<Staff>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("CURRENT");
  const [roleFilter, setRoleFilter] = useState<RoleCode | "">("");
  const [sort, setSort] = useState<"ASC" | "DESC">("ASC");
  const [showFilters, setShowFilters] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [teamSchedule, setTeamSchedule] = useState<Record<string, ScheduleTeamSummaryItem>>({});
  const [detailDirty, setDetailDirty] = useState(false);
  const revision = useRef(0);
  const selectedRow = useRef<HTMLButtonElement | null>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    const request = ++revision.current;
    const live = () => !signal?.aborted && request === revision.current;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ status: filter });
    if (query.trim()) params.set("search", query.trim());
    try {
      const items = await api<Staff[]>(`/v1/staff?${params}`, { signal });
      if (!live()) return;
      setStaff(items);
      // Deep link ?integrante= recupera la ficha exacta al volver de agenda.
      const requested = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("integrante");
      setSelected((member) => items.find((item) => item.id === (member?.id ?? requested)) ?? member);
    } catch (cause) {
      if (live()) setError(cause instanceof ApiError ? cause.message : "No pudimos cargar el equipo.");
    } finally {
      if (live()) setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 240);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  useEffect(() => {
    if (!canReadSchedules) return;
    const controller = new AbortController();
    void getTeamSchedules(controller.signal).then(({ items }) => {
      if (!controller.signal.aborted) setTeamSchedule(Object.fromEntries(items.map((item) => [item.staffMemberId, item])));
    }).catch(() => undefined);
    return () => controller.abort();
  }, [canReadSchedules]);

  useEffect(() => {
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    if (selected) detailHeading.current?.focus();
    else selectedRow.current?.focus();
  }, [selected?.id]);

  function selectMember(member?: Staff, trigger?: HTMLButtonElement) {
    if (member?.id === selected?.id) return;
    if (detailDirty && !window.confirm("Hay cambios de responsabilidades sin guardar. ¿Querés descartarlos?")) return;
    if (trigger) selectedRow.current = trigger;
    setDetailDirty(false);
    setSelected(member);
    // Ficha direccionable (contexto compartible y retorno exacto desde agenda).
    const url = new URL(window.location.href);
    if (member) url.searchParams.set("integrante", member.id);
    else url.searchParams.delete("integrante");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }
  async function refreshMember() {
    const member = selected;
    if (member) {
      const [identity, assignments] = await Promise.all([
        api<Omit<Staff, "roles">>(`/v1/staff/${member.id}`),
        api<RoleItem[]>(`/v1/staff/${member.id}/roles`),
      ]);
      setSelected((value) => value?.id === member.id ? { ...identity, roles: assignments.map(({ role }) => role) } : value);
    }
    await load();
  }

  const canCreate = capabilities.includes("iam.staff.create");
  const filtered = staff.filter((member) => !roleFilter || member.roles.includes(roleFilter))
    .sort((a, b) => staffName(a).localeCompare(staffName(b), "es-AR") * (sort === "DESC" ? -1 : 1));
  const filtersApplied = filter !== "CURRENT" || Boolean(roleFilter) || sort !== "ASC";
  return <div className={`content team-content ${selected ? "has-selection" : ""}`}>
    {!embedded && <header className="page-header"><h1 className="page-title">Equipo</h1></header>}
    {error && <ErrorState title="Error de equipo" message={error} onRetry={() => void load()} />}
    <section className="split team-split" aria-label="Personal">
      <div className={`directory ${selected ? "mobile-hidden-when-selected" : ""}`}>
        <div className="team-directory-toolbar">
          <label className="team-search"><Search size={17} aria-hidden="true" /><span className="sr-only">Buscar integrantes</span>
            <input type="search" maxLength={200} placeholder="Buscar personal" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <Button type="button" variant={filtersApplied ? "primary" : "secondary"} aria-label="Filtrar personal" aria-haspopup="dialog" onClick={() => setShowFilters(true)}><Settings2 size={19} aria-hidden="true" /></Button>
          {canCreate && <Button type="button" aria-label="Incorporar integrante" aria-haspopup="dialog" onClick={() => setShowCreate(true)}><Plus size={21} aria-hidden="true" /></Button>}
        </div>
        <div className="team-list-heading"><h2>{query.trim() ? "Resultados" : "Personal"}</h2>
          {!loading && <span className="muted">{filtered.length}{staff.length === 100 && !roleFilter ? "+" : ""} integrantes</span>}
        </div>
        {loading ? <LoadingState label="Cargando integrantes…" /> : filtered.length > 0 ? <ul className="team-directory-list">
          {filtered.map((member) => <li key={member.id}><button type="button" className="staff-row team-person-row" aria-pressed={selected?.id === member.id}
            onClick={(event) => selectMember(member, event.currentTarget)}>
            <StaffAvatar member={member} />
            <span><strong className="staff-name">{staffName(member)}</strong><small className="staff-meta">{member.roles.length ? member.roles.map(roleName).join(" · ") : "Sin responsabilidades"}</small></span>
            <StatusPill tone={tone(member.accessStatus)}>{accessName(member.accessStatus)}</StatusPill>
            <ChevronRight size={16} aria-hidden="true" />
          </button></li>)}
        </ul> : !error && <EmptyState title="Sin coincidencias" detail="Probá otra búsqueda o restablecé los filtros."
          action={<Button type="button" variant="secondary" onClick={() => { setQuery(""); setFilter("CURRENT"); setRoleFilter(""); setSort("ASC"); }}>Restablecer</Button>} />}
      </div>
      <div className={`detail member-panel ${!selected ? "mobile-hidden-empty" : ""}`}>
        {selected ? <><button type="button" className="mobile-back" onClick={() => selectMember()}><ArrowLeft size={17} aria-hidden="true" /> Volver al equipo</button>
          <MemberDetail key={`${selected.id}-${selected.revision}`} headingRef={detailHeading} member={selected} schedule={teamSchedule[selected.id]}
            capabilities={capabilities} onDirtyChange={setDetailDirty} onChanged={refreshMember} /></>
          : <EmptyState title="Seleccioná una persona" detail="Consultá su perfil, actividad y accesos." />}
      </div>
    </section>
    {showFilters && <StaffFilterSheet filter={filter} role={roleFilter} sort={sort} onDismiss={() => setShowFilters(false)}
      onApply={(next, role, order) => { setFilter(next); setRoleFilter(role); setSort(order); setShowFilters(false); }} />}
    {showCreate && <CreateMember canAssignRoles={capabilities.includes("iam.roles.assign")} canInvite={capabilities.includes("iam.invitations.issue")} onClose={()=>setShowCreate(false)} onCreated={async()=>{setShowCreate(false);await load();}} />}
  </div>;
}

function StaffFilterSheet({ filter, role, sort, onDismiss, onApply }: {
  filter: Filter; role: RoleCode | ""; sort: "ASC" | "DESC";
  onDismiss: () => void; onApply: (filter: Filter, role: RoleCode | "", sort: "ASC" | "DESC") => void;
}) {
  const [draft, setDraft] = useState({ filter, role, sort });
  const id = useId();
  return <ModalSurface labelId="team-filter-title" className="yk-sheet team-member-dialog stack" onDismiss={onDismiss}>
    <header className="team-sheet-header"><h2 id="team-filter-title" tabIndex={-1}>Filtrar personal</h2>
      <Button type="button" variant="ghost" aria-label="Cerrar filtros" onClick={onDismiss}><X size={18} aria-hidden="true" /></Button>
    </header>
    <div className="yk-field"><label htmlFor={`${id}-status`}>Estado del integrante</label>
      <select id={`${id}-status`} value={draft.filter} onChange={(event) => setDraft({ ...draft, filter: event.target.value as Filter })}>
        {Object.entries(staffFilters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    <div className="yk-field"><label htmlFor={`${id}-role`}>Responsabilidad</label>
      <select id={`${id}-role`} value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as RoleCode | "" })}>
        <option value="">Todas</option>{roles.map((item) => <option key={item} value={item}>{roleName(item)}</option>)}
      </select>
    </div>
    <div className="yk-field"><label htmlFor={`${id}-sort`}>Orden</label>
      <select id={`${id}-sort`} value={draft.sort} onChange={(event) => setDraft({ ...draft, sort: event.target.value as "ASC" | "DESC" })}>
        <option value="ASC">Nombre A–Z</option><option value="DESC">Nombre Z–A</option>
      </select>
    </div>
    <div className="form-actions">
      <Button type="button" variant="secondary" onClick={() => onApply("CURRENT", "", "ASC")}>Restablecer</Button>
      <Button type="button" onClick={() => onApply(draft.filter, draft.role, draft.sort)}>Aplicar filtros</Button>
    </div>
  </ModalSurface>;
}

function CreateMember({canAssignRoles,canInvite,onClose,onCreated}:{canAssignRoles:boolean;canInvite:boolean;onClose:()=>void;onCreated:()=>void}){
  const [form,setForm]=useState({firstName:"",lastName:"",email:"",phone:"",inviteNow:canInvite,roles:[] as RoleCode[]});const [step,setStep]=useState<"EDIT"|"REVIEW"|"RESULT">("EDIT");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [result,setResult]=useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const attempt = useRef<{ body: string; operationId: string } | null>(null);
  useEffect(() => { titleRef.current?.focus(); }, [step]);
  function toggle(role:RoleCode){if(!canAssignRoles)return;setForm(value=>({...value,roles:value.roles.includes(role)?value.roles.filter(item=>item!==role):[...value.roles,role]}));}
  function review(event:React.FormEvent){event.preventDefault();setError("");if(form.inviteNow&&!form.email){setError("Ingresá un correo para enviar la invitación.");return;}setStep("REVIEW");}
  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    const body=JSON.stringify({...form,inviteNow:canInvite && form.inviteNow,email:form.email||undefined,phone:form.phone||undefined,lastName:form.lastName||undefined,roles:canAssignRoles?form.roles:[]});
    if (attempt.current?.body !== body) attempt.current = { body, operationId: crypto.randomUUID() };
    try {
      const { data } = await api<{data:{id:string;invitationId?:string}}>("/v1/staff",{method:"POST",operationId:attempt.current.operationId,body});
      let delivery="La persona quedó registrada sin acceso activo.";
      if (data.invitationId) {
        try {
          const invitations = await api<Invitation[]>(`/v1/staff/${data.id}/invitations`);
          const invitation = invitations.find(item => item.id === data.invitationId);
          delivery = invitation?.deliveryStatus === "SENT" ? "La persona quedó registrada y la invitación fue enviada."
            : invitation?.deliveryStatus === "FAILED" ? "La persona quedó registrada. La entrega de la invitación falló y puede reemitirse desde el detalle."
            : "La persona quedó registrada y la invitación está pendiente de entrega.";
        } catch {
          delivery = "La persona quedó registrada. Consultá el estado de la invitación desde su ficha.";
        }
      }
      setResult(delivery);
      setStep("RESULT");
    } catch(error) {
      setError(error instanceof ApiError && error.status < 500 ? error.message : "No pudimos confirmar la incorporación. Reintentá desde esta revisión para conservar el mismo intento.");
    } finally {
      setBusy(false);
    }
  }
  return <ModalSurface labelId="create-title" className="yk-sheet stack team-member-dialog" onDismiss={()=>{if(!busy) (step === "RESULT" ? onCreated : onClose)();}}>
    <h2 id="create-title" ref={titleRef} tabIndex={-1}>{step==="EDIT"?"Incorporar integrante":step==="REVIEW"?"Revisá la incorporación":"Incorporación registrada"}</h2>
    {error&&<ErrorState title="Error de incorporación" message={error} />}
    {step==="EDIT"&&<form className="stack" onSubmit={review}>
      <div className="form-grid"><Field label="Nombre" autoComplete="given-name" required value={form.firstName} onChange={event=>setForm({...form,firstName:event.target.value})}/><Field label="Apellido" autoComplete="family-name" value={form.lastName} onChange={event=>setForm({...form,lastName:event.target.value})}/><Field label="Correo" type="email" autoComplete="email" required={form.inviteNow} value={form.email} onChange={event=>setForm({...form,email:event.target.value})}/><Field label="Teléfono" type="tel" autoComplete="tel" value={form.phone} onChange={event=>setForm({...form,phone:event.target.value})}/></div>
      {canInvite && <label className="check-row"><input type="checkbox" checked={form.inviteNow} onChange={event=>setForm({...form,inviteNow:event.target.checked})}/> Enviar invitación ahora</label>}
      {canAssignRoles&&<div><span className="field-caption">Responsabilidades propuestas</span><div className="role-grid">{roles.map(role=><button type="button" className={`role-toggle ${form.roles.includes(role)?"active":""}`} aria-pressed={form.roles.includes(role)} key={role} onClick={()=>toggle(role)}>{roleName(role)}</button>)}</div></div>}
      <div className="modal-actions"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit">Revisar</Button></div>
    </form>}
    {step==="REVIEW"&&<div className="stack">
      <Summary items={[{ label: "Persona", value: form.firstName + " " + form.lastName }, { label: "Responsabilidades", value: form.roles.length?form.roles.map(roleName).join(", "):"Ninguna" }, { label: "Invitación", value: form.inviteNow?`Se intentará enviar a ${form.email}`:"Se emitirá más adelante" }]} />
      <div className="notice">El acceso se activa cuando la persona acredita su identidad y acepta la invitación.</div>
      <div className="modal-actions"><Button variant="ghost" disabled={busy} onClick={()=>setStep("EDIT")}>Volver</Button><Button loading={busy} onClick={confirm}>{busy?"Confirmando…":"Confirmar incorporación"}</Button></div>
    </div>}
    {step==="RESULT"&&<div className="stack"><SuccessState title="Incorporación registrada" message={result} /><div className="modal-actions"><Button onClick={onCreated}>Ver equipo</Button></div></div>}
  </ModalSurface>;
}

const profileViews = [
  { value: "summary", label: "Resumen" }, { value: "activity", label: "Actividad" }, { value: "economy", label: "Economía" },
];
const profileViewOrder = profileViews.map(({ value }) => value);

function MemberDetail({member,schedule,capabilities,onDirtyChange,onChanged,headingRef}:{member:Staff;schedule?:ScheduleTeamSummaryItem;capabilities:string[];onDirtyChange:(dirty:boolean)=>void;onChanged:()=>Promise<void>;headingRef:RefObject<HTMLHeadingElement|null>}){
  const [selectedRoles,setSelectedRoles]=useState<RoleCode[]>(member.roles);const [roleItems,setRoleItems]=useState<RoleItem[]>([]);const [grants,setGrants]=useState<Grant[]>([]);const [history,setHistory]=useState<History[]>([]);const [invitations,setInvitations]=useState<Invitation[]>([]);const [roleMode,setRoleMode]=useState<"READ"|"EDIT"|"REVIEW">("READ");const [message,setMessage]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [lifecycle,setLifecycle]=useState<Lifecycle>();const [reason,setReason]=useState("");const [showAllHistory,setShowAllHistory]=useState(false);
  const can=(capability:string)=>capabilities.includes(capability);const rolesDirty=useMemo(()=>JSON.stringify([...selectedRoles].sort())!==JSON.stringify([...member.roles].sort()),[member.roles,selectedRoles]);useEffect(()=>onDirtyChange(rolesDirty),[rolesDirty,onDirtyChange]);useEffect(()=>()=>onDirtyChange(false),[onDirtyChange]);
  const [profileView, setProfileView] = useState("summary");
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [issuingInvitation, setIssuingInvitation] = useState(false);
  const profilePanelId = useId();
  const profilePanel = useRef<HTMLDivElement>(null);
  useViewTransition(profilePanel, profileView, profileViewOrder);
  const profileTabs = profileViews.filter(({ value }) => value === "summary" || (value === "activity" ? can("attendance.read.all") : can("economy.settlement.read")));
  const loadDetails=useCallback(async()=>{const tasks:Promise<void>[]=[];if(can("iam.roles.read"))tasks.push(api<RoleItem[]>(`/v1/staff/${member.id}/roles`).then(setRoleItems),api<History[]>(`/v1/staff/${member.id}/roles/history`).then(items=>setHistory(value=>[...value.filter(item=>item.action),...items])));if(can("iam.staff.read"))tasks.push(api<Invitation[]>(`/v1/staff/${member.id}/invitations`).then(setInvitations));if(can("iam.grants.read"))tasks.push(api<Grant[]>(`/v1/staff/${member.id}/grants`).then(setGrants));if(can("iam.access.read"))tasks.push(api<History[]>(`/v1/staff/${member.id}/access/history`).then(items=>setHistory(value=>[...value.filter(item=>item.role),...items])));await Promise.all(tasks);},[capabilities,member.id]);useEffect(()=>{loadDetails().catch(()=>setError("No pudimos cargar todos los detalles administrativos."));},[loadDetails]);
  function toggleRole(role:RoleCode){if(member.isLastOwner&&role==="OWNER"&&selectedRoles.includes("OWNER"))return;setSelectedRoles(value=>value.includes(role)?value.filter(item=>item!==role):[...value,role]);}
  async function saveRoles(){setBusy(true);setError("");try{const addingOwner=selectedRoles.includes("OWNER")&&!member.roles.includes("OWNER");const removingOwner=!selectedRoles.includes("OWNER")&&member.roles.includes("OWNER");await api(`/v1/staff/${member.id}/roles`,{method:"PATCH",operationId:crypto.randomUUID(),body:JSON.stringify({roles:selectedRoles,revision:member.revision,sensitiveConfirmation:addingOwner?"ASSIGN OWNER":removingOwner?"REMOVE OWNER":undefined})});setMessage("Las responsabilidades fueron confirmadas por el servidor.");setRoleMode("READ");onDirtyChange(false);await onChanged();}catch(error){setError(error instanceof ApiError&&error.code==="STALE_REVISION"?"Otra persona modificó este integrante. Actualizamos el detalle; revisá las diferencias antes de confirmar.":error instanceof ApiError?error.message:"No se pudieron actualizar los roles.");await onChanged();}finally{setBusy(false);}}
  async function grantScheduleManage(){if(!receptionist)return;setBusy(true);setError("");try{await api(`/v1/staff/${member.id}/grants`,{method:"POST",operationId:crypto.randomUUID(),body:JSON.stringify({roleAssignmentId:receptionist.id,capability:"schedules.manage"})});setMessage("Permiso para administrar horarios concedido.");await loadDetails();}catch(error){setError(error instanceof ApiError&&error.code==="STALE_REVISION"?"El permiso cambió en el servidor. Actualizamos el detalle.":error instanceof ApiError?error.message:"No se pudo conceder el permiso.");await loadDetails().catch(()=>undefined);}finally{setBusy(false);}}
  async function revokeScheduleManage(){if(!scheduleGrant)return;if(!window.confirm("¿Revocar el permiso para administrar horarios?"))return;setBusy(true);setError("");try{await api(`/v1/grants/${scheduleGrant.id}/revoke`,{method:"POST",operationId:crypto.randomUUID()});setMessage("Permiso para administrar horarios revocado.");await loadDetails();}catch(error){setError(error instanceof ApiError?error.message:"No se pudo revocar el permiso.");await loadDetails().catch(()=>undefined);}finally{setBusy(false);}}
  async function grantFinanceManage(){if(!receptionist)return;setBusy(true);setError("");try{await api(`/v1/staff/${member.id}/grants`,{method:"POST",operationId:crypto.randomUUID(),body:JSON.stringify({roleAssignmentId:receptionist.id,capability:"obligations.pay"})});setMessage("Permiso para registrar pagos de liquidaciones concedido.");await loadDetails();}catch(error){setError(error instanceof ApiError&&error.code==="STALE_REVISION"?"El permiso cambió en el servidor. Actualizamos el detalle.":error instanceof ApiError?error.message:"No se pudo conceder el permiso.");await loadDetails().catch(()=>undefined);}finally{setBusy(false);}}
  async function revokeFinanceManage(){if(!financeGrant)return;if(!window.confirm("¿Revocar el permiso para registrar pagos de liquidaciones?"))return;setBusy(true);setError("");try{await api(`/v1/grants/${financeGrant.id}/revoke`,{method:"POST",operationId:crypto.randomUUID()});setMessage("Permiso para registrar pagos revocado.");await loadDetails();}catch(error){setError(error instanceof ApiError?error.message:"No se pudo revocar el permiso.");await loadDetails().catch(()=>undefined);}finally{setBusy(false);}}
  async function revokeGrant(id:string){if(!window.confirm("¿Revocar este permiso adicional de forma inmediata?"))return;setBusy(true);try{await api(`/v1/grants/${id}/revoke`,{method:"POST",operationId:crypto.randomUUID()});await loadDetails();setMessage("Permiso adicional revocado.");}catch(error){setError(error instanceof ApiError?error.message:"No se pudo revocar.");}finally{setBusy(false);}}
  async function invitationAction(action: "issue" | "reissue" | "revoke", id?: string, email?: string) {
    if (busy) return;
    if (action === "issue" && !email) { setIssuingInvitation(true); return; }
    if (action !== "issue" && !id) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const url = action === "issue" ? `/v1/staff/${member.id}/invitations` : `/v1/invitations/${id}/${action}`;
      await api(url, { method: "POST", operationId: crypto.randomUUID(), body: email ? JSON.stringify({ email }) : undefined });
      setMessage(action === "revoke" ? "Invitación revocada." : "La entrega de la invitación fue solicitada.");
    } catch (cause) {
      const uncertain = !(cause instanceof ApiError) || cause.status >= 500 || cause.code === "EXTERNAL_OUTCOME_UNKNOWN";
      setError(uncertain ? "No pudimos confirmar la entrega. Consultá el estado de la invitación antes de volver a enviar."
        : cause instanceof ApiError ? cause.message : "No se pudo actualizar la invitación.");
    } finally {
      setIssuingInvitation(false);
      try { await loadDetails(); }
      catch { setError((current) => current || "No pudimos actualizar el estado de la invitación."); }
      setBusy(false);
    }
  }
  async function confirmLifecycle(){if(!lifecycle||reason.trim().length<3)return;setBusy(true);setError("");try{await api(`/v1/staff/${member.id}/access/${lifecycle}`,{method:"POST",operationId:crypto.randomUUID(),body:JSON.stringify({revision:member.revision,reason})});setMessage("El estado fue confirmado y las sesiones afectadas se bloquearon.");setLifecycle(undefined);setReason("");await onChanged();}catch(error){setError(error instanceof ApiError?error.message:"No se pudo modificar el acceso.");}finally{setBusy(false);}}
  const receptionist=roleItems.find(item=>item.role==="RECEPTIONIST");const scheduleGrant=grants.find(grant=>grant.capability==="schedules.manage");const financeGrant=grants.find(grant=>grant.capability==="obligations.pay");const otherGrants=grants.filter(grant=>grant.capability!=="schedules.manage"&&grant.capability!=="obligations.pay");const sortedHistory=[...history].sort((a,b)=>new Date(b.occurredAt??b.createdAt??0).getTime()-new Date(a.occurredAt??a.createdAt??0).getTime());
  return <>
    <header className="team-profile-identity"><StaffAvatar member={member} />
      <h2 ref={headingRef} tabIndex={-1}>{staffName(member)}</h2>
      <div className="role-summary">{member.roles.map((role) => <span key={role}>{roleName(role)}</span>)}
        <StatusPill tone={member.employmentStatus === "ACTIVE" ? "positive" : "neutral"}>{employmentName(member.employmentStatus)}</StatusPill></div>
    </header>
    <div className="team-profile-actions">
      {can("bookings.read") && <Link className="button secondary"
        href={`/agenda?professional=${encodeURIComponent(member.id)}&returnTo=${encodeURIComponent(`/team?vista=personal&integrante=${member.id}`)}`}>Ver agenda</Link>}
      {can("iam.staff.update") && <Button type="button" variant="secondary" aria-haspopup="dialog" onClick={() => setEditingIdentity(true)}>Editar</Button>}
    </div>
    {profileTabs.length > 1 && <SegmentedControl mode="tabs" label="Perfil del integrante" value={profileView} onValueChange={setProfileView}
      options={profileTabs.map((view) => ({ ...view, panelId: `${profilePanelId}-${view.value}` }))} />}
    <div ref={profilePanel} className="team-profile-panels">
      <div id={`${profilePanelId}-summary`} role={profileTabs.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={profileTabs.length > 1 ? `${profilePanelId}-summary-tab` : undefined} hidden={profileView !== "summary"}>
      {error&&<ErrorState title="Error de detalle" message={error} />}{message&&<SuccessState title="Operación registrada" message={message} />}
    {(can("schedules.read") || can("staff-services.read")) && <section className="team-profile-group" aria-label="Configuración profesional">
      <h3>Configuración profesional</h3>
      <ul className="team-directory-list">
        {can("schedules.read") && <li><Link className="team-profile-row" href={`/team/${member.id}/schedule`}>
          <CalendarClock size={19} aria-hidden="true" /><span><strong>Jornada habitual</strong>{schedule && <small>{formatTodayLabel(schedule)}</small>}</span>
          <ChevronRight size={16} aria-hidden="true" />
        </Link></li>}
        {can("staff-services.read") && member.roles.includes("BARBER") && <li><Link className="team-profile-row" href={`/team/${member.id}/services`}>
          <Settings2 size={19} aria-hidden="true" /><span><strong>Servicios habilitados</strong></span><ChevronRight size={16} aria-hidden="true" />
        </Link></li>}
      </ul>
    </section>}
    {can("iam.staff.read") && <section className="section"><div className="section-head"><h3>Contacto</h3></div>
      <Summary items={[{ label: "Correo autorizado", value: member.email ?? "Sin correo" }, { label: "Teléfono", value: member.phone ?? "No informado" }]} className="compact" /></section>}
    {can("iam.roles.read")&&<section className="section"><div className="section-head"><div><h3>Roles y responsabilidades</h3><p className="muted">{roleMode==="READ"?"Responsabilidades vigentes confirmadas.":roleMode==="EDIT"?"Prepará un borrador; todavía no se aplicó ningún cambio.":"Revisá las diferencias antes de confirmar."}</p></div>{roleMode==="READ"&&can("iam.roles.assign")&&<button className="link-button" onClick={()=>setRoleMode("EDIT")}>Editar roles</button>}</div>{roleMode==="READ"?<div className="role-summary">{member.roles.map(role=><StatusPill key={role}>{roleName(role)}</StatusPill>)}</div>:roleMode==="EDIT"?<><div className="role-grid">{roles.map(role=><button className={`role-toggle ${selectedRoles.includes(role)?"active":""}`} disabled={member.isLastOwner&&role==="OWNER"&&selectedRoles.includes(role)} key={role} onClick={()=>toggleRole(role)}>{roleName(role)}</button>)}</div>{member.isLastOwner&&<div className="notice">Este es el único Dueño válido. Para retirarlo, primero habilitá a otra persona como Dueño.</div>}<div className="form-actions"><button className="button ghost" onClick={()=>{setSelectedRoles(member.roles);setRoleMode("READ");}}>Cancelar</button><Button disabled={!rolesDirty} onClick={()=>setRoleMode("REVIEW")}>Revisar cambios</Button></div></>:<RoleReview current={member.roles} next={selectedRoles} busy={busy} onBack={()=>setRoleMode("EDIT")} onConfirm={saveRoles}/>}</section>}
    {can("iam.staff.read")&&<InvitationSection invitations={invitations} busy={busy} canIssue={can("iam.invitations.issue")&&!(member.accessStatus==="ACTIVE"&&member.employmentStatus==="ACTIVE")&&member.accessStatus!=="SUSPENDED"&&member.accessStatus!=="REVOKED"&&member.employmentStatus!=="INACTIVE"} canReissue={can("iam.invitations.reissue")} canRevoke={can("iam.invitations.revoke")} activeAccount={member.accessStatus==="ACTIVE"&&member.employmentStatus==="ACTIVE"} onAction={invitationAction}/>}
    {receptionist&&can("iam.grants.read")&&<section className="section"><div className="section-head"><div><h3>Permisos adicionales</h3><p className="muted">Sólo para la responsabilidad de Recepción.</p></div>{can("iam.grants.issue")&&<div className="inline"><label className="check-row"><input type="checkbox" checked={Boolean(scheduleGrant)} disabled={busy} onChange={event=>event.target.checked?grantScheduleManage():revokeScheduleManage()}/> Administrar horarios</label><label className="check-row"><input type="checkbox" checked={Boolean(financeGrant)} disabled={busy} onChange={event=>event.target.checked?grantFinanceManage():revokeFinanceManage()}/> Registrar pagos de liquidaciones</label></div>}</div><div className="resource-list">{otherGrants.map(grant=><div className="resource-row" key={grant.id}><div><strong>{capabilityName(grant.capability)}</strong><span>Alcance del Business · Vigente</span></div>{can("iam.grants.revoke")&&<button className="link-button" disabled={busy} onClick={()=>revokeGrant(grant.id)}>Revocar</button>}</div>)}{!grants.length&&<p className="muted">Sin permisos adicionales vigentes.</p>}</div></section>}
    {can("iam.access.read")&&<AccessSection member={member} capabilities={capabilities} busy={busy} onAction={setLifecycle}/>}
    {(can("iam.roles.read")||can("iam.access.read"))&&<section className="section"><div className="section-head"><div><h3>Historial reciente</h3><p className="muted">Hechos administrativos; no se pueden editar.</p></div></div>{sortedHistory.length?<div className="audit-list">{(showAllHistory?sortedHistory:sortedHistory.slice(0,5)).map((item,index)=>{const when=new Date(item.occurredAt??item.revokedAt??item.effectiveAt??item.createdAt??Date.now()).toLocaleString("es-AR");const actor=item.action?(item.actorName&&String(item.actorName).trim()?String(item.actorName):(item.actorAccountId?"Autor no disponible":"Procedimiento del sistema")):(item.revokedAt?(item.revokedByName&&String(item.revokedByName).trim()?String(item.revokedByName):(item.revokedByAccountId?"Autor no disponible":"Procedimiento del sistema")):(item.assignedByName&&String(item.assignedByName).trim()?String(item.assignedByName):(item.assignedByAccountId?"Autor no disponible":"Procedimiento del sistema")));const outcomeName=item.action?(item.outcome==="DENIED"?"Rechazado":item.outcome==="FAILED"?"Fallido":item.outcome==="UNKNOWN"?"Desconocido":"Confirmado"):"Confirmado";return <div className="audit-item" key={`${item.action??item.role}-${index}`}><strong>{eventName(item)}</strong><span>{when} - Realizado por: {actor}. Resultado: {outcomeName}.</span></div>;})}</div>:<p className="muted">No hay cambios administrativos registrados.</p>}</section>}
    {sortedHistory.length>5&&!showAllHistory&&<button className="link-button" onClick={()=>setShowAllHistory(true)}>Ver historial completo</button>}{showAllHistory&&sortedHistory.length>5&&<button className="link-button" onClick={()=>setShowAllHistory(false)}>Ocultar historial</button>}{lifecycle&&<LifecycleDialog action={lifecycle} reason={reason} setReason={setReason} busy={busy} onCancel={()=>{setLifecycle(undefined);setReason("");}} onConfirm={confirmLifecycle}/>}
      </div>
      {profileTabs.filter(({ value }) => value !== "summary").map(({ value }) => <div key={value} id={`${profilePanelId}-${value}`} role="tabpanel"
        aria-labelledby={`${profilePanelId}-${value}-tab`} hidden={profileView !== value}>
        {profileView === value && (value === "activity" ? <MemberActivity id={member.id} /> : <MemberEconomy id={member.id} />)}
      </div>)}
    </div>
    {editingIdentity && <EditMemberIdentity member={member} onDismiss={() => setEditingIdentity(false)} onSaved={onChanged} />}
    {issuingInvitation && <InvitationIssueSheet initialEmail={member.email ?? ""} busy={busy}
      onDismiss={() => setIssuingInvitation(false)} onSubmit={(email) => void invitationAction("issue", undefined, email)} />}
  </>;
}

function InvitationIssueSheet({ initialEmail, busy, onDismiss, onSubmit }: {
  initialEmail: string; busy: boolean; onDismiss: () => void; onSubmit: (email: string) => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const close = () => { if (!busy) onDismiss(); };
  return <ModalSurface labelId="team-invitation-title" className="yk-sheet team-member-dialog stack" onDismiss={close}>
    <h2 id="team-invitation-title" tabIndex={-1}>Emitir invitación</h2>
    <form className="stack" onSubmit={(event) => { event.preventDefault(); if (!busy && email.trim()) onSubmit(email.trim()); }}>
      <Field label="Correo de la persona" type="email" autoComplete="email" required disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
      <div className="form-actions"><Button type="button" variant="secondary" disabled={busy} onClick={close}>Cancelar</Button>
        <Button type="submit" loading={busy} disabled={!email.trim()}>Solicitar invitación</Button></div>
    </form>
  </ModalSurface>;
}

function RoleReview({current,next,busy,onBack,onConfirm}:{current:RoleCode[];next:RoleCode[];busy:boolean;onBack:()=>void;onConfirm:()=>void}){const added=next.filter(role=>!current.includes(role));const removed=current.filter(role=>!next.includes(role));const ownerChange=added.includes("OWNER")||removed.includes("OWNER");return <div className="stack"><Summary items={[{ label: "Roles actuales", value: current.length?current.map(roleName).join(", "):"Ninguno" }, { label: "Roles nuevos", value: next.length?next.map(roleName).join(", "):"Ninguno" }, { label: "Se agregan", value: added.length?added.map(roleName).join(", "):"Ninguno" }, { label: "Se retiran", value: removed.length?removed.map(roleName).join(", "):"Ninguno" }]} />{ownerChange&&<div className="notice">Cambiar el rol Dueño modifica autoridad administrativa. Los contextos retirados dejan de ser válidos y sus permisos adicionales se revocan.</div>}<div className="form-actions"><button className="button ghost" disabled={busy} onClick={onBack}>Volver</button><Button disabled={busy} onClick={onConfirm}>{busy?"Confirmando…":"Confirmar roles"}</Button></div></div>}

function InvitationSection({invitations,busy,canIssue,canReissue,canRevoke,activeAccount,onAction}:{invitations:Invitation[];busy:boolean;canIssue:boolean;canReissue:boolean;canRevoke:boolean;activeAccount:boolean;onAction:(action:"issue"|"reissue"|"revoke",id?:string)=>void}){const latest=invitations[0];const status=(item:Invitation)=>item.status==="ACCEPTED"?"Aceptada":item.status==="REVOKED"?"Revocada":item.status==="EXPIRED"?"Vencida":item.deliveryStatus==="FAILED"?"Entrega fallida":item.deliveryStatus==="SENT"?"Enviada":"Pendiente de envío";if(activeAccount){return <section className="section"><div className="section-head"><div><h3>Acceso al sistema</h3><p className="muted">La cuenta está vinculada y su acceso está habilitado.</p></div></div>{latest&&<div className="invitation-card"><div><strong>{status(latest)}</strong><span>{latest.email}</span><span>Vence {new Date(latest.expiresAt).toLocaleString("es-AR")}</span></div><StatusPill tone="positive">{status(latest)}</StatusPill></div>}</section>;}return <section className="section"><div className="section-head"><div><h3>Invitación de acceso</h3><p className="muted">El registro Staff y la entrega de acceso son estados distintos.</p></div>{canIssue&&(!latest||latest.status!=="PENDING")&&<button className="link-button" disabled={busy} onClick={()=>onAction("issue")}>Emitir invitación</button>}</div>{latest?<div className="invitation-card"><div><strong>{status(latest)}</strong><span>{latest.email}</span><span>Vence {new Date(latest.expiresAt).toLocaleString("es-AR")}</span></div><StatusPill tone={latest.status==="ACCEPTED"?"positive":latest.deliveryStatus==="FAILED"||latest.status==="EXPIRED"?"danger":"warning"}>{status(latest)}</StatusPill><div className="inline">{canReissue&&["PENDING","EXPIRED","REVOKED"].includes(latest.status)&&<button className="link-button" disabled={busy} onClick={()=>onAction("reissue",latest.id)}>Reemitir</button>}{canRevoke&&latest.status==="PENDING"&&<button className="link-button danger-link" disabled={busy} onClick={()=>onAction("revoke",latest.id)}>Revocar</button>}</div></div>:<p className="muted">Todavía no se emitió una invitación.</p>}</section>;}

function AccessSection({member,capabilities,busy,onAction}:{member:Staff;capabilities:string[];busy:boolean;onAction:(value:Lifecycle)=>void}){const restricted=member.isLastOwner;const actions:{key:Lifecycle;label:string;cap:string;danger?:boolean;primary?:boolean}[]=[];const emp=member.employmentStatus;const acc=member.accessStatus;if(emp==="ACTIVE"){if(acc==="ACTIVE"){actions.push({key:"suspend",label:"Suspender",cap:"iam.access.suspend",primary:true},{key:"revoke",label:"Revocar acceso",cap:"iam.access.revoke",danger:true},{key:"offboard",label:"Finalizar relación",cap:"iam.access.offboard",danger:true});}else if(acc==="SUSPENDED"){actions.push({key:"reactivate",label:"Reactivar",cap:"iam.access.reactivate",primary:true},{key:"revoke",label:"Revocar acceso",cap:"iam.access.revoke",danger:true},{key:"offboard",label:"Finalizar relación",cap:"iam.access.offboard",danger:true});}else if(acc==="REVOKED"){actions.push({key:"offboard",label:"Finalizar relación",cap:"iam.access.offboard",danger:true});}}else if(emp==="INACTIVE"&&acc==="REVOKED"){actions.push({key:"reonboard",label:"Reincorporar",cap:"iam.access.reonboard",primary:true});}return <section className="section"><div className="section-head"><div><h3>Control de acceso</h3><p className="muted">Las acciones sensibles registran motivo y revocan las sesiones afectadas.</p></div></div>{member.isSelf&&<><div className="notice">Tu acceso se administra desde Mi cuenta. Los cambios administrativos sobre tu relación laboral deben realizarlos otros Dueños autorizados.</div>{member.isLastOwner&&<div className="notice">Este es el único Dueño válido; la protección administrativa evita dejar al negocio sin administradores.</div>}</>}{!member.isSelf&&member.isLastOwner&&<div className="notice">Este es el único Dueño válido. Habilitá primero a otro Dueno para suspender, revocar o finalizar esta relación.</div>}{!member.isSelf&&actions.length>0&&<><div className="action-grid">{actions.filter(a=>a.primary).map(a=><button key={a.key} className={`button ${a.danger?"danger":"secondary"}`} disabled={busy||restricted||!capabilities.includes(a.cap)} onClick={()=>onAction(a.key)}>{a.label}</button>)}</div>{actions.filter(a=>!a.primary).length>0&&<div className="secondary-actions">{actions.filter(a=>!a.primary).map(a=><button key={a.key} className="link-button" disabled={busy||restricted||!capabilities.includes(a.cap)} onClick={()=>onAction(a.key)}>{a.label}</button>)}</div>}</>}{!member.isSelf&&!actions.length&&<p className="muted">No hay acciones de acceso disponibles para este estado.</p>}</section>}

function LifecycleDialog({action,reason,setReason,busy,onCancel,onConfirm}:{action:Lifecycle;reason:string;setReason:(value:string)=>void;busy:boolean;onCancel:()=>void;onConfirm:()=>void}) {
  const title=action==="suspend"?"Suspender el acceso":action==="reactivate"?"Reactivar el acceso":action==="revoke"?"Revocar el acceso":action==="offboard"?"Finalizar la relación laboral":"Reincorporar a la persona";
  const destructive = ["revoke", "offboard"].includes(action);
  return <ModalSurface labelId="lifecycle-title" initialFocus="#lifecycle-title" className="yk-sheet stack team-member-dialog" onDismiss={()=>{if(!busy)onCancel();}}>
    <h2 id="lifecycle-title" tabIndex={-1}>{title}</h2>
    <p className="muted">El motivo quedará en el historial. Las sesiones operativas se bloquearán cuando corresponda.</p>
    <Field label="Motivo" value={reason} onChange={event=>setReason(event.target.value)} minLength={3} maxLength={500}/>
    <div className="modal-actions"><Button variant="ghost" disabled={busy} onClick={onCancel}>Cancelar</Button><Button variant={destructive?"danger":"primary"} loading={busy} disabled={reason.trim().length<3} onClick={onConfirm}>{busy?"Confirmando…":"Confirmar"}</Button></div>
  </ModalSurface>;
}
