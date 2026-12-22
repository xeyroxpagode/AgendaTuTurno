"use client";
import { internalPath } from "@/lib/commercial-routes";
import "./inventory.css";

import { cloneElement, useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Box, ChevronRight, MoreHorizontal, PackagePlus, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { ModalSurface } from "@youngkingz/ui/interaction";
import { Button, ErrorState, SegmentedControl, StatusPill, SuccessState, UnknownState } from "@youngkingz/ui";
import { api, ApiError } from "@/lib/api/client";
import { inventoryItemSchema, inventoryMovementSchema, inventoryValidationMessage, MAX_STOCK } from "@youngkingz/contracts";
import { loadInventory, loadMovements, mutateInventory, operationStatus, type InventorySnapshot, type PendingInventoryOperation, type StockCount, type StockItem, type StockLocation, type StockMovement, type StockPosition } from "./api";
import { OrdersWorkspace } from "@/features/orders/OrdersWorkspace";
import { getAttendance, listAttendances, type AttendanceSummary } from "@/features/attendance/api";
import { ReceptionInventory } from "./ReceptionInventory";
import { fileChecksum, imageDimensions, mediaApi } from "@/features/media/api";
import { createClient } from "@/lib/supabase/client";

type Context={businessId:string;roleAssignmentId:string;role:string;staffMemberId:string;capabilities:string[]};
type Flow='NEW'|'EDIT'|'OPENING'|'RECEIPT'|'TRANSFER'|'REALLOCATE'|'LOSS'|'RETURN'|'ISSUE'|'CONSUME'|'COUNT'|'MINIMUM'|'CORRECT'|'LIFECYCLE'|'LOCATION'|'ACCESS'|'ADJUST';
type DraftLine={sku:string;locationId:string;purpose:'SALE'|'INTERNAL';quantity:string};
type Draft={name:string;sku:string;description:string;category:string;use:'SALE'|'INTERNAL'|'MIXED';price:string;cost:string;parentId:string;imageUrl:string;lines:DraftLine[];reason:string;effectiveAt:string;destinationLocationId:string;destinationPurpose:'SALE'|'INTERNAL';usedByStaffMemberId:string;attendanceId:string;observed:string;minimum:string;staffMemberId:string;sourceReference:string;fitForUse:boolean;allowed:boolean;active:boolean};
const titles:Record<Flow,string>={NEW:'Nuevo artículo',EDIT:'Editar artículo',OPENING:'Stock inicial',RECEIPT:'Registrar mercadería',TRANSFER:'Mover stock',REALLOCATE:'Cambiar destino de uso',LOSS:'Registrar pérdida',RETURN:'Devolución física',ISSUE:'Registrar salida física',CONSUME:'Registrar consumo',COUNT:'Contar stock',MINIMUM:'Configurar mínimo',CORRECT:'Corregir movimiento',LIFECYCLE:'Estado del artículo',LOCATION:'Ubicación de stock',ACCESS:'Acceso a existencias',ADJUST:'Confirmar recuento'};
const flowAuthority:Record<Flow,string>={NEW:'inventory.manage',EDIT:'inventory.manage',OPENING:'inventory.adjust',RECEIPT:'inventory.operate',TRANSFER:'inventory.operate',REALLOCATE:'inventory.operate',LOSS:'inventory.operate',RETURN:'inventory.operate',ISSUE:'inventory.operate',CONSUME:'inventory.consume',COUNT:'inventory.operate',MINIMUM:'inventory.manage',CORRECT:'inventory.adjust',LIFECYCLE:'inventory.manage',LOCATION:'inventory.manage',ACCESS:'inventory.manage',ADJUST:'inventory.adjust'};
const kindLabel:Record<string,string>={OPENING:'Recuento inicial',RECEIPT:'Entrada de mercadería',CONSUMPTION:'Consumo real',LOSS:'Pérdida',RETURN:'Devolución física',TRANSFER:'Traslado',REALLOCATE:'Cambio de destino',ISSUE:'Salida física',ADJUSTMENT:'Ajuste por recuento',CORRECTION:'Corrección compensatoria',DELIVERY:'Entrega física'};
const useLabel=(use:string)=>use==='SALE'?'Producto · Venta':use==='INTERNAL'?'Insumo · Uso interno':'Producto · Uso mixto';
const money=(value:number)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:2}).format(value/100);
const empty:InventorySnapshot={items:[],locations:[],positions:[],counts:[],professionals:[]};
const attendanceStatus = { COMPLETED: 'Completada', PARTIAL: 'Parcial', INTERRUPTED: 'Interrumpida' } as Record<string, string>;

function supplyStock(positions: StockPosition[]) {
  return {
    available: positions.reduce((total, position) => total + Math.max(0, position.physical), 0),
    discrepancy: positions.some((position) => position.physical < 0),
    belowMinimum: positions.some((position) => position.minimum !== null && position.physical < position.minimum),
  };
}
const localNow=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const integer=(s:string)=>{const n=Number(s);if(s.trim()===''||!Number.isInteger(n)||n<0||n>MAX_STOCK)throw new Error(`Ingresá unidades enteras entre 0 y ${MAX_STOCK.toLocaleString('es-AR')}.`);return n;};
const toMinor=(s:string)=>{if(!s.trim())return null;const n=Number(s.replace(',','.'));if(!Number.isFinite(n)||n<0||Math.round(n*100)>MAX_STOCK)throw new Error('Revisá el importe.');return Math.round(n*100);};

function InventoryDialog({title,children,close,inspector=false,dirty=false,locked=false}:{title:string;children:ReactNode|((requestClose:()=>void)=>ReactNode);close:()=>void;inspector?:boolean;dirty?:boolean;locked?:boolean}){
  const titleId = useId();
  const [discard, setDiscard] = useState(false);
  const keepEditing = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasDiscarding = useRef(false);
  const requestClose = () => {
    if (locked) return;
    if (dirty) setDiscard(true);
    else close();
  };
  useEffect(() => {
    if (discard) keepEditing.current?.focus();
    else if (wasDiscarding.current) closeButton.current?.focus();
    wasDiscarding.current = discard;
  }, [discard]);
  return <ModalSurface className={`inv-dialog ${inspector ? "inv-inspector" : "inv-flow"}`}
    labelId={titleId} initialFocus={inspector ? "h2" : "input:not([readonly]):not(:disabled), select:not(:disabled), textarea:not(:disabled)"}
    onDismiss={requestClose}>
    <header><h2 id={titleId} tabIndex={-1}>{title}</h2><button ref={closeButton} type="button" className="inv-icon" aria-label="Cerrar" disabled={locked} onClick={requestClose}><X size={20} aria-hidden="true" /></button></header>
    {discard ? <div className="inv-discard">
      <h3>¿Descartar cambios?</h3><p>Los datos que escribiste todavía no se guardaron.</p>
      <button ref={keepEditing} className="button primary" onClick={() => setDiscard(false)}>Seguir editando</button>
      <button className="button" onClick={close}>Descartar cambios</button>
    </div> : typeof children === 'function' ? children(requestClose) : children}
  </ModalSurface>;
}
function Field({label,children,help}:{label:string;children:ReactNode;help?:string}){const id=useId();return <div className="inv-field"><label htmlFor={id}>{label}</label>{cloneElement(children as ReactElement<{id:string;'aria-describedby'?:string}>,{id,'aria-describedby':help?`${id}-help`:undefined})}{help&&<small id={`${id}-help`}>{help}</small>}</div>;}

export function InventoryWorkspace({supplies=false,initialView='ROOT',initialItemId,initialCreate=false}:{supplies?:boolean;initialView?:'ROOT'|'CATALOG'|'HISTORY'|'LOCATIONS'|'COUNTS'|'PEDIDOS';initialItemId?:string;initialCreate?:boolean}){
  const pathname = internalPath(usePathname());
  const router = useRouter();
  const params=useSearchParams();const [context,setContext]=useState<Context|null>(null);const [data,setData]=useState(empty);
  // REV-O03.01 · modalidad persistida en URL validada (SALE por defecto).
  const [inventoryPurpose,setInventoryPurpose]=useState<'SALE'|'INTERNAL'>(params.get('purpose')==='INTERNAL'?'INTERNAL':'SALE');
  const changeInventoryPurpose=(purpose:'SALE'|'INTERNAL')=>{
    setInventoryPurpose(purpose);
    const next=new URLSearchParams(params.toString());
    if(purpose==='SALE')next.delete('purpose');else next.set('purpose',purpose);
    const suffix=next.toString();
    router.replace(`${pathname}${suffix?`?${suffix}`:''}`,{scroll:false});
  };
  const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [message,setMessage]=useState('');const [offline,setOffline]=useState(false);
  const [view,setView]=useState<'ROOT'|'CATALOG'|'HISTORY'|'LOCATIONS'|'COUNTS'|'PEDIDOS'>(initialView);const [query,setQuery]=useState('');const [menu,setMenu]=useState(false);const [filters,setFilters]=useState(false);const [attentionOnly,setAttentionOnly]=useState(false);const [filterLocation,setFilterLocation]=useState('');const [useFilter,setUseFilter]=useState('ALL');
  const [selected,setSelected]=useState<StockItem|null>(null);const [flow,setFlow]=useState<Flow|null>(null);const [draft,setDraft]=useState<Draft|null>(null);const [dirty,setDirty]=useState(false);const [preview,setPreview]=useState(false);const [formError,setFormError]=useState('');const [busy,setBusy]=useState(false);const submitting=useRef(false);

  const [pending,setPending]=useState<PendingInventoryOperation|null>(null);const [canReplay,setCanReplay]=useState(false);const [movement,setMovement]=useState<StockMovement|null>(null);const [count,setCount]=useState<StockCount|null>(null);const [editLocation,setEditLocation]=useState<StockLocation|null>(null);
  const [history,setHistory]=useState<StockMovement[]>([]);const [nextCursor,setNextCursor]=useState<string|null>(null);const [historySku,setHistorySku]=useState('');const [historyLoading,setHistoryLoading]=useState(false);
  const [attendances,setAttendances]=useState<AttendanceSummary[]>([]);
  const [attendanceError, setAttendanceError] = useState("");
  // TP26 · foto comercial del SKU (asset SKU READY); no altera stock ni publicación.
  const photoInput=useRef<HTMLInputElement>(null);
  const [photoBusy,setPhotoBusy]=useState(false);
  const [photoError,setPhotoError]=useState("");
  const entryConsumed=useRef(false);
  const historyEntryConsumed = useRef(false);
  const entryAttendanceId = params.get('attendance');
  const can=(c:string)=>context?.capabilities.includes(c)??false;const barber=context?.role==='BARBER';const canOperate=can('inventory.operate');const canManage=can('inventory.manage');const canAdjust=can('inventory.adjust');
  const operational = supplies || barber || (context?.role==='RECEPTIONIST'&&inventoryPurpose==='INTERNAL');
  const [_consumptionReturn, setConsumptionReturn] = useState<string | null>(null);
  const storageKey=context?`ykz-h04-draft:${context.businessId}:${context.staffMemberId}:${context.roleAssignmentId}`:'';const pendingKey=context?`ykz-h04-pending:${context.businessId}:${context.staffMemberId}`:'';
  const load=useCallback(async()=>{
    const [c,s]=await Promise.all([api<Context>('/v1/iam/context'),loadInventory()]);setContext(c);setData(s);setSelected(old=>old?s.items.find(i=>i.id===old.id)??null:null);return s;
  },[]);
  useEffect(()=>{load().catch(e=>setError(e instanceof Error?e.message:'No pudimos cargar el inventario.')).finally(()=>setLoading(false));const update=()=>setOffline(!navigator.onLine);update();window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[load]);
  useEffect(()=>{if(!context)return;try{const saved=sessionStorage.getItem(pendingKey);if(saved){setPending(JSON.parse(saved));setError('Hay una operación pendiente de confirmar. Consultá su estado.');}const savedDraft=sessionStorage.getItem(storageKey);if(savedDraft){const s=JSON.parse(savedDraft);if(!Object.hasOwn(flowAuthority,s.flow)||!context.capabilities.includes(flowAuthority[s.flow as Flow])){sessionStorage.removeItem(storageKey);setError('Tus permisos actuales no permiten retomar ese borrador.');return;}if(!s.draft||!Array.isArray(s.draft.lines))throw new Error('Invalid draft');const subject=s.selectedId?data.items.find(i=>i.id===s.selectedId):null;const currentCount=s.countId?data.counts.find(c=>c.id===s.countId):null;const loc=s.locationId?data.locations.find(l=>l.id===s.locationId):null;if(s.selectedId&&!subject)return;setSelected(subject??null);setCount(currentCount??null);setMovement(s.movement??null);setEditLocation(loc??null);setFlow(s.flow);setDraft(s.draft);setDirty(true);}}catch{/* corrupted local draft cannot authorize any write */}},[context?.staffMemberId,pendingKey,storageKey]);
  useEffect(()=>{if(!storageKey)return;if(flow&&draft&&dirty)sessionStorage.setItem(storageKey,JSON.stringify({flow,draft,selectedId:selected?.id,countId:count?.id,locationId:editLocation?.id,movement}));else if(!flow)sessionStorage.removeItem(storageKey);},[flow,draft,dirty,storageKey,selected?.id,count?.id,editLocation?.id,movement]);
  useEffect(()=>{if(context&&flow&&!context.capabilities.includes(flowAuthority[flow])){setFlow(null);setDraft(null);setDirty(false);setSelected(null);setError('Tus permisos actuales no permiten retomar ese borrador.');}},[context?.capabilities,flow]);
  useEffect(()=>{const guard=(e:BeforeUnloadEvent)=>{if(dirty||pending||busy){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard);},[dirty,pending,busy]);
  useEffect(()=>{document.querySelector('.app-shell')?.classList.toggle('inventory-focused',!!flow);return()=>document.querySelector('.app-shell')?.classList.remove('inventory-focused');},[flow]);
  useEffect(() => {
    if (flow !== 'CONSUME') return;
    let live = true;
    setAttendanceError('');
    setAttendances([]);
    void listAttendances().then(async ({ items }) => {
      const terminal = items.filter((item) => item.status !== 'IN_PROGRESS');
      if (entryAttendanceId && !terminal.some((item) => item.id === entryAttendanceId)) {
        const { attendance } = await getAttendance(entryAttendanceId);
        if (attendance.status === 'IN_PROGRESS') throw new Error('La atención todavía está en curso.');
        terminal.unshift(attendance);
      }
      if (live) setAttendances(terminal);
    }).catch(() => {
      if (live) setAttendanceError('No se pudieron consultar las atenciones.');
    });
    return () => { live = false; };
  }, [flow, entryAttendanceId]);
  useEffect(()=>{if(!context||entryConsumed.current)return;entryConsumed.current=true;
    if(sessionStorage.getItem(storageKey))return;
    if(params.get('attendance')&&context.capabilities.includes('inventory.consume'))openFlow('CONSUME',null);
    else if(initialCreate){if(context.capabilities.includes('inventory.manage'))openFlow('NEW',null);else setError('No tenés permiso para crear artículos.');}
    else if(initialItemId||params.get('articulo')){const requestedId=initialItemId??params.get('articulo');const subject=data.items.find(i=>i.id===requestedId);if(subject)setSelected(subject);else setError('No encontramos ese artículo en tu ámbito autorizado.');}
    if(initialView==='HISTORY')void showHistory();
  },[context?.staffMemberId]);
  const change=(patch:Partial<Draft>)=>{if(busy||pending)return;setDraft(d=>d?{...d,...patch}:d);setDirty(true);setPreview(false);setFormError('');};
  const changeLine=(index:number,patch:Partial<DraftLine>)=>{if(!draft)return;change({lines:draft.lines.map((l,i)=>i===index?{...l,...patch}:l)});};
  const linePosition=(line:DraftLine):StockPosition|undefined=>data.positions.find(p=>p.sku===line.sku&&p.locationId===line.locationId&&p.purpose===line.purpose);
  function closeFlow() {
    if (flow === 'CONSUME' && entryAttendanceId) {
      const url = new URL(window.location.href);
      url.searchParams.delete('attendance');
      url.searchParams.delete('professional');
      window.history.replaceState(null, '', url);
    }
    setFlow(null);
    setDraft(null);
    setDirty(false);
    setPreview(false);
    setFormError('');
    setEditLocation(null);
    if (storageKey) sessionStorage.removeItem(storageKey);
  }
  function openFlow(kind:Flow,article:StockItem|null=selected,c?:StockCount,loc?:StockLocation){
    if(pending){setError('Consultá el estado de la operación pendiente antes de continuar.');return;}
    setSelected(article);setCount(c??null);setEditLocation(loc??null);setFlow(kind);setDirty(false);setPreview(false);setFormError('');setMenu(false);
    const defaultItem=article??data.items.find(i=>i.active&&(kind!=='CONSUME'||i.use!=='SALE'));
    const purpose=kind==='CONSUME'||defaultItem?.use==='INTERNAL'?'INTERNAL':'SALE';
    const defaultPosition=data.positions.find(p=>p.sku===defaultItem?.sku&&p.purpose===purpose&&data.locations.some(l=>l.id===p.locationId&&l.active));
    const locationId=c?.locationId??loc?.id??defaultPosition?.locationId??data.locations.find(l=>l.active)?.id??'';
    setDraft({name:article?.name??loc?.name??'',sku:article?.sku??'',description:article?.description??'',category:article?.category??'',use:article?.use??'INTERNAL',price:article?.priceMinor==null?'':String(article.priceMinor/100),cost:article?.costMinor==null?'':String(article.costMinor/100),parentId:article?.parentId??'',imageUrl:article?.imageUrl??'',
      lines:[{sku:c?.sku??defaultItem?.sku??'',locationId:kind==='MINIMUM'?'':locationId,purpose:c?.purpose??purpose,quantity:String(kind==='RECEIPT'&&article?.minimum?Math.max(1,article.minimum-article.physical):1)}],reason:kind==='OPENING'?'Recuento físico inicial':kind==='CORRECT'?'':c?.reason??'',effectiveAt:localNow(),destinationLocationId:data.locations.find(l=>l.active&&l.id!==locationId)?.id??'',destinationPurpose:purpose==='SALE'?'INTERNAL':'SALE',usedByStaffMemberId:params.get('professional')??context?.staffMemberId??'',attendanceId:params.get('attendance')??'',observed:c?String(c.observed):'',minimum:article?.minimum==null?'':String(article.minimum),staffMemberId:loc?.staffMemberId??'',sourceReference:'',fitForUse:false,allowed:true,active:loc?.active??true});
  }
  async function refresh(){setError('');setLoading(true);try{await load();return true;}catch(e){setError(e instanceof Error?e.message:'No pudimos actualizar.');return false;}finally{setLoading(false);}}
  async function showHistory(sku=''){setMenu(false);setSelected(null);setView('HISTORY');setHistorySku(sku);setHistoryLoading(true);try{const r=await loadMovements(sku||undefined);setHistory(r.items);setNextCursor(r.nextCursor);}catch(e){setError(e instanceof Error?e.message:'No se pudo cargar el historial.');}finally{setHistoryLoading(false);}}
  useEffect(() => {
    if (!context || initialView !== 'HISTORY' || historyEntryConsumed.current) return;
    historyEntryConsumed.current = true;
    void showHistory();
  }, [context, initialView]);

  function returnToInventory() {
    if (pathname.startsWith('/inventario/')) {
      router.replace('/inventario');
      return;
    }
    setView('ROOT');
    setQuery('');
    setMenu(false);
  }
  async function moreHistory(){if(!nextCursor)return;setHistoryLoading(true);try{const r=await loadMovements(historySku||undefined,nextCursor);setHistory(h=>[...h,...r.items]);setNextCursor(r.nextCursor);}finally{setHistoryLoading(false);}}
  function operation():PendingInventoryOperation{
    if(!draft||!flow)throw new Error('Reabrí el formulario.');const d=draft;let path='';let body:unknown;let method='POST';
    const reason=d.reason.trim();const line=d.lines[0]!;
    if(flow==='NEW'||flow==='EDIT'){
      const fields={name:d.name,description:d.description,category:d.category,use:d.use,priceMinor:toMinor(d.price),costMinor:can('inventory.cost.read')?toMinor(d.cost):selected?.costMinor??null,imageUrl:d.imageUrl.trim()||null};
      if(flow==='NEW'){body=inventoryItemSchema.parse({...fields,sku:d.sku,unit:'unidad',parentId:d.parentId||null,minimum:d.minimum.trim()===''?null:integer(d.minimum)});path='/v1/inventory/items';}
      else{path=`/v1/inventory/items/${selected!.id}`;method='PATCH';body={...fields,expectedRevision:selected!.revision};}
    }else if(flow==='LOCATION'){
      body={name:d.name,staffMemberId:d.staffMemberId||null,active:d.active,...(editLocation?{expectedRevision:editLocation.revision}:{})};path=`/v1/inventory/locations${editLocation?`/${editLocation.id}`:''}`;method=editLocation?'PATCH':'POST';
    }else if(flow==='ACCESS'){path=`/v1/inventory/locations/${editLocation!.id}/access`;body={staffMemberId:d.staffMemberId,allowed:d.allowed};
    }else if(flow==='MINIMUM'){path='/v1/inventory/minimums';body={sku:selected!.sku,locationId:d.lines[0]!.locationId||null,quantity:d.minimum.trim()===''?null:integer(d.minimum)};
    }else if(flow==='LIFECYCLE'){path=`/v1/inventory/items/${selected!.id}/lifecycle`;body={expectedRevision:selected!.revision,active:!selected!.active,reason};
    }else if(flow==='CORRECT'){path=`/v1/inventory/movements/${movement!.id}/correct`;body={reason};
    }else if(flow==='ADJUST'){path=`/v1/inventory/counts/${count!.id}/adjust`;body={reason,expectedVersion:count!.referenceVersion};
    }else if(flow==='COUNT'){path='/v1/inventory/counts';body={sku:line.sku,locationId:line.locationId,purpose:line.purpose,observedQuantity:integer(d.observed),expectedVersion:linePosition(line)?.version??0,observedAt:new Date(d.effectiveAt).toISOString(),reason,...(count?{previousCountId:count.id}:{})};
    }else if(flow==='CONSUME'){path='/v1/inventory/consumptions';const at=attendances.find(a=>a.id===d.attendanceId);body={sku:line.sku,locationId:line.locationId,purpose:'INTERNAL',quantity:integer(line.quantity),attendanceId:d.attendanceId||null,...(at?{attendanceRevision:at.revision}:{}),usedByStaffMemberId:d.usedByStaffMemberId,effectiveAt:new Date(d.effectiveAt).toISOString(),reason};
    }else{
      path='/v1/inventory/movements';body=inventoryMovementSchema.parse({kind:flow,lines:d.lines.map(l=>({...l,quantity:integer(l.quantity)})),reason,effectiveAt:new Date(d.effectiveAt).toISOString(),...(flow==='TRANSFER'?{destinationLocationId:d.destinationLocationId}:{}),...(flow==='REALLOCATE'?{destinationPurpose:d.destinationPurpose}:{}),...(['ISSUE','RETURN'].includes(flow)?{sourceReference:d.sourceReference}:{}),...(flow==='RETURN'&&d.fitForUse?{fitForUse:true}:{})});
    }
    if(!['NEW','EDIT','LOCATION','ACCESS','MINIMUM'].includes(flow)&&reason.length<3)throw new Error('Escribí un motivo de al menos 3 caracteres.');
    return {id:crypto.randomUUID(),path,method,body};
  }
  /**
   * TP26 · REV-O04.06/C05.01: sube la foto de venta del SKU (cuota → URL firmada
   * → finalize) y la asocia al MISMO artículo con su revisión. No publica ni
   * cambia stock, precio o costos.
   */
  async function uploadSkuPhoto(){
    const file=photoInput.current?.files?.[0];
    if(!file||!selected)return;
    setPhotoBusy(true);setPhotoError("");
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Usá una imagen JPEG, PNG o WebP.');
      const [{width,height},checksum]=await Promise.all([imageDimensions(file),fileChecksum(file)]);
      const asset=await mediaApi.reserve({kind:'SKU',mimeType:file.type,bytes:file.size,width,height,checksumSha256:checksum});
      const intent=await mediaApi.uploadIntent(asset.id);
      const uploaded=await createClient().storage.from('media').uploadToSignedUrl(intent.path,intent.token,file,{contentType:file.type});
      if(uploaded.error)throw new Error('No pudimos subir la foto.');
      await mediaApi.finalize(asset.id);
      await api(`/v1/inventory/items/${selected.id}`,{method:'PATCH',operationId:crypto.randomUUID(),body:JSON.stringify({
        expectedRevision:selected.revision,name:selected.name,description:selected.description,category:selected.category,
        use:selected.use,priceMinor:selected.priceMinor,costMinor:selected.costMinor,imageUrl:selected.imageUrl,imageAssetId:asset.id,
      })});
      if(photoInput.current)photoInput.current.value="";
      await load();setMessage('Foto de venta actualizada.');
    }catch(e){setPhotoError(e instanceof Error?e.message:'No pudimos actualizar la foto.');}
    finally{setPhotoBusy(false);}
  }
  async function committed(op:PendingInventoryOperation,result?:Record<string,unknown>){
    if (op.path === '/v1/inventory/consumptions') {
      const { attendanceId } = op.body as { attendanceId: string | null };
      setConsumptionReturn(attendanceId ?? null);
    }
    setPending(null);setCanReplay(false);sessionStorage.removeItem(pendingKey);closeFlow();setMessage(result?.discrepancy?'Operación confirmada. Se conservó la discrepancia de stock.':flow==='NEW'?'Artículo creado. Todavía no tiene existencias.':'Operación confirmada.');
    try{const s=await load();
      // REV-O04.03 · tras el alta confirmada se abre la ficha REAL del artículo,
      // con el stock inicial como operación separada y voluntaria.
      if(op.path==='/v1/inventory/items'&&op.method==='POST')setSelected(s.items.find(i=>i.id===result?.id)??null);
      if(view==='HISTORY')await showHistory(historySku);}catch{setError('La operación se confirmó. No pudimos actualizar la lectura; recargá el inventario.');}
  }
  async function execute(op:PendingInventoryOperation){
    if(submitting.current)return;submitting.current=true;setBusy(true);setFormError('');
    // Persist identity before sending: reload after response loss can reconcile the original attempt.
    sessionStorage.setItem(pendingKey,JSON.stringify(op));
    try{const r=await mutateInventory(op);await committed(op,r.data);}
    catch(e){
      if(!(e instanceof ApiError)||e.status>=500){setPending(op);setFormError('No pudimos confirmar esta operación. Consultá su estado antes de continuar.');}
      else{sessionStorage.removeItem(pendingKey);setFormError(e.code==='STALE_REVISION'?'El stock cambió. Conservamos tus datos. Actualizá y revisá el preview.':e.message);setPreview(false);}
    }finally{submitting.current=false;setBusy(false);}
  }
  async function submit(e:FormEvent){e.preventDefault();if(busy||pending||offline||loading)return;try{const op=operation();if(!preview){setPreview(true);return;}await execute(op);}catch(e){setFormError(inventoryValidationMessage(e));}}
  async function reconcile(){if(!pending||busy)return;setBusy(true);try{const r=await operationStatus(pending.id);if(r.status==='SUCCEEDED')await committed(pending,r.responseBody);else if(r.status==='FAILED'){setPending(null);sessionStorage.removeItem(pendingKey);setFormError('La operación no se confirmó. Revisá los datos antes de volver a enviar.');setPreview(false);}else setFormError('La operación sigue en procesamiento. Volvé a consultar su estado.');}catch(e){if(e instanceof ApiError&&e.status===404){setCanReplay(true);setFormError('No se encontró un intento confirmado. Podés reenviar la operación original con su misma identidad.');}else setFormError('No pudimos consultar el estado. Conservamos la identidad de la operación.');}finally{setBusy(false);}}
  const activeLocations = data.locations.filter((location) => location.active);
  const activeLocationIds = new Set(activeLocations.map((location) => location.id));
  const availablePositions = (sku: string, locationId?: string) => data.positions.filter((position) =>
    position.sku === sku && position.purpose === 'INTERNAL' && activeLocationIds.has(position.locationId) && (!locationId || position.locationId === locationId));
  const ownerRoot=context?.role==='OWNER' && view==='ROOT' && !supplies;
  const byPurpose = new Map<string, StockPosition[]>();
  if (ownerRoot) for (const position of data.positions) {
    if (position.purpose !== inventoryPurpose || (filterLocation && position.locationId !== filterLocation)) continue;
    const positions = byPurpose.get(position.sku) ?? [];
    positions.push(position);
    byPurpose.set(position.sku, positions);
  }
  const visible=data.items.filter(i=>{
    if (view!=='CATALOG' && !i.active) return false;
    if (operational && i.use==='SALE') return false;
    if (ownerRoot && i.use!=='MIXED' && i.use!==inventoryPurpose) return false;
    if (!ownerRoot && useFilter!=='ALL' && i.use!==useFilter) return false;
    if (!`${i.name} ${i.sku} ${i.category} ${useLabel(i.use)}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())) return false;
    if (!filterLocation) return true;
    if (ownerRoot) return byPurpose.has(i.sku);
    return operational ? availablePositions(i.sku,filterLocation).length>0 : data.positions.some(p=>p.sku===i.sku&&p.locationId===filterLocation);
  });
  function severity(i: StockItem) {
    if (!ownerRoot) return i.criticality;
    const positions=byPurpose.get(i.sku) ?? [];
    if (!positions.length) return 'NO_POSITION';
    if (positions.some(p=>p.physical<0)) return 'NEGATIVE';
    if (positions.every(p=>p.physical===0)) return 'ZERO';
    if (positions.some(p=>p.criticality==='LOW') || i.criticality==='LOW') return 'LOW';
    return 'OK';
  }
  const critical=operational?[]:visible.filter(i=>['LOW','ZERO','NEGATIVE'].includes(severity(i)));
  const visibleRows=attentionOnly?critical:visible;
  function row(i: StockItem) {
    if (operational) {
      const positions = availablePositions(i.sku, filterLocation);
      const stock = supplyStock(positions);
      return <button type="button" key={i.id} className="inv-row" aria-haspopup="dialog" onClick={() => setSelected(i)}>
        <span className="inv-row-main"><strong>{i.name}</strong>{i.category && <small>{i.category}</small>}
          {stock.discrepancy ? <small className="inv-danger">Saldo pendiente de revisión</small> : stock.belowMinimum && <small className="inv-warning">Por debajo del mínimo de la ubicación</small>}
        </span>
        <span className="inv-quantity">{positions.length ? stock.available : '—'}<small>{!positions.length ? 'Sin saldo registrado' : stock.available === 0 ? 'Sin unidades para uso' : 'Unidades para uso'}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>;
    }
    const status=severity(i);
    const quantity=ownerRoot ? (byPurpose.get(i.sku) ?? []).reduce((sum,p)=>sum+p.physical,0) : i.physical;
    return <button key={i.id} className="inv-row" aria-haspopup="dialog" onClick={()=>setSelected(i)}><span className="inv-row-main"><strong>{i.name}</strong><small>{useLabel(i.use)}{view==='CATALOG'?` · ${i.active?'Activo':'Inactivo'}${i.published?' · Publicado':''}`:''}</small>{status==='LOW'&&view!=='CATALOG'&&<small className="inv-warning">{ownerRoot?'Por debajo del mínimo':`Falta ${i.shortage} para el mínimo`}</small>}{status==='NEGATIVE'&&<small className="inv-danger">Saldo negativo · requiere revisión</small>}</span>{view!=='CATALOG'&&<span className={`inv-quantity ${status==='ZERO'||status==='NEGATIVE'?'inv-danger':status==='LOW'?'inv-warning':''}`}>{quantity}<small>{status==='NO_POSITION'?'Sin existencias registradas':status==='ZERO'?'Sin stock':'unidades'}</small></span>}<ChevronRight size={16} aria-hidden="true"/></button>;
  }
  const activeTitle=view==='CATALOG'?'Artículos':view==='HISTORY'?'Movimientos':view==='LOCATIONS'?'Ubicaciones':view==='COUNTS'?'Recuentos':view==='PEDIDOS'?'Pedidos':supplies||barber?'Insumos':'Inventario';
  if(loading&&!context)return <section className="content inv-content" aria-busy="true"><h1>Inventario</h1><p role="status">Cargando existencias…</p><div className="inv-skeleton"/></section>;
  if(!context)return <section className="content inv-content"><h1>Inventario</h1><ErrorState title="Error de inventario" message={error} onRetry={refresh} /></section>;
  const selectedPositions = selected && operational ? availablePositions(selected.sku) : [];
  const selectedSupply = supplyStock(selectedPositions);
  const receptionRoot=context.role==='RECEPTIONIST'&&view==='ROOT';
  return <section className="inv-content" aria-label={activeTitle}>
    {!receptionRoot&&<header className="inv-context">{view!=='ROOT'&&<button className="inv-icon" aria-label="Volver al inventario" onClick={returnToInventory}><ArrowLeft size={20}/></button>}<h1 tabIndex={-1}>{activeTitle}</h1><div className="inv-context-actions">{canOperate&&view==='ROOT'&&<button className="button primary inv-desktop" onClick={()=>openFlow('RECEIPT',null)}><PackagePlus size={18}/>Registrar mercadería</button>}{canManage&&view==='CATALOG'&&<button className="inv-icon" aria-label="Crear artículo" onClick={()=>openFlow('NEW',null)}><Plus size={22}/></button>}<button className="inv-icon" aria-label="Más opciones de inventario" aria-expanded={menu} onClick={()=>setMenu(!menu)}><MoreHorizontal size={22}/></button></div></header>}
    {menu&&<div className="inv-menu" role="navigation" aria-label="Opciones de inventario">{canOperate&&<button onClick={()=>openFlow('RECEIPT',null)}>Registrar mercadería</button>}<button onClick={()=>void showHistory()}>Historial de movimientos</button>{canManage&&<button onClick={async()=>{setMenu(false);try{const r=await api<{consistent:boolean}>('/v1/inventory/reconciliation');setMessage(r.consistent?'Ledger comprobado. Todas las posiciones y versiones coinciden.':'Detectamos diferencias entre el ledger y sus posiciones. Requiere revisión técnica.');}catch(e){setError(e instanceof Error?e.message:'No pudimos comprobar el ledger.');}}}>Comprobar ledger</button>}{can('orders.read')&&<button onClick={()=>{setView('PEDIDOS');setMenu(false);}}>Pedidos</button>}{!barber&&<><button onClick={()=>{setView('CATALOG');setMenu(false);}}>Gestionar artículos</button><button onClick={()=>{setView('LOCATIONS');setMenu(false);}}>Ubicaciones</button><button onClick={()=>{setView('COUNTS');setMenu(false);}}>Recuentos y discrepancias</button></>}{can('inventory.consume')&&<button onClick={()=>openFlow('CONSUME',null)}>Registrar consumo</button>}</div>}
    <div className="inv-canvas">
      {view==='PEDIDOS'&&<OrdersWorkspace/>}
      {offline&&<p className="inv-banner inv-warning" role="status">Sin conexión. Podés consultar la última lectura; las operaciones están pausadas.</p>}
      {error&&<ErrorState title="Error de inventario" message={error} onRetry={refresh} />}
      {message&&<SuccessState title="Operación registrada" message={message} />}
      {pending&&<UnknownState title="Resultado de operación incierto" message="Conservamos su identidad para evitar duplicados." onCheck={reconcile} />}
      {receptionRoot&&<ReceptionInventory data={data} purpose={inventoryPurpose} onPurpose={changeInventoryPurpose} query={query} onQuery={setQuery} onSelect={setSelected} onReceipt={canOperate?()=>openFlow('RECEIPT',null):undefined} onOrders={can('orders.read')?()=>setView('PEDIDOS'):undefined} onMenu={()=>setMenu(!menu)}/>}
      {!receptionRoot&&['ROOT','CATALOG'].includes(view)&&<>
        {ownerRoot&&<SegmentedControl label="Tipo de existencias" value={inventoryPurpose}
          onValueChange={value=>{changeInventoryPurpose(value==='INTERNAL'?'INTERNAL':'SALE');setQuery('');}}
          options={[{value:'SALE',label:'Productos'},{value:'INTERNAL',label:'Insumos'}]}/>}
        <div className="inv-searchbar"><label className="inv-search"><Search size={20} aria-hidden="true"/><span className="sr-only">{operational?'Buscar insumo':'Buscar producto o insumo'}</span><input type="search" placeholder={operational?'Buscar insumo…':'Buscar producto o insumo…'} value={query} onChange={e=>setQuery(e.target.value)}/></label><button type="button" className="inv-icon inv-filter" aria-label={operational?'Filtrar insumos':'Filtrar inventario'} aria-expanded={filters} onClick={()=>setFilters(!filters)}><SlidersHorizontal size={20} aria-hidden="true"/></button></div>
        {filters&&<div className="inv-filters">{!operational&&<><Field label="Estado"><select value={attentionOnly?'ATTENTION':'ALL'} onChange={e=>setAttentionOnly(e.target.value==='ATTENTION')}><option value="ALL">Todos</option><option value="ATTENTION">Necesitan atención</option></select></Field>{!ownerRoot&&<Field label="Uso"><select value={useFilter} onChange={e=>setUseFilter(e.target.value)}><option value="ALL">Todos los usos</option><option value="SALE">Venta</option><option value="INTERNAL">Uso interno</option><option value="MIXED">Mixto</option></select></Field>}</>}<Field label="Ubicación"><select value={filterLocation} onChange={e=>setFilterLocation(e.target.value)}><option value="">Todas</option>{(operational?activeLocations:data.locations).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></Field></div>}
        {operational&&<div className="inv-supply-actions">
          {can('inventory.consume')&&<Button onClick={()=>openFlow('CONSUME',null)}>Registrar consumo</Button>}
          <Button variant="secondary" onClick={()=>void showHistory()}>Consumos recientes</Button>
        </div>}
        <div className={`inv-root-grid ${critical.length&&view==='ROOT'?'has-attention':''}`}>
          {critical.length>0&&view==='ROOT'&&<aside className="inv-attention"><h2>Necesitan atención <span>{critical.length}</span></h2>{critical.map(row)}</aside>}
          <div className="inv-list"><h2>{view==='CATALOG'?'Catálogo de artículos':operational||inventoryPurpose==='INTERNAL'?'Existencias para uso interno':'Productos para venta'}</h2>{visibleRows.map(row)}
            {!data.items.length?<div className="inv-empty"><Box size={32} aria-hidden="true"/><h3>{operational?'Todavía no hay insumos registrados':'Todavía no hay artículos'}</h3>{canManage&&!operational&&<button className="button primary" onClick={()=>openFlow('NEW',null)}>Crear artículo</button>}</div>:!visibleRows.length&&<div className="inv-empty"><h3>{query?`Sin resultados para “${query}”`:'No hay artículos con esos filtros'}</h3><button className="button" onClick={()=>{setQuery('');setAttentionOnly(false);setFilterLocation('');setUseFilter('ALL');}}>Limpiar búsqueda</button></div>}
          </div>
        </div></>}
      {view==='LOCATIONS'&&<><div className="inv-section-head"><h2>Dónde están las existencias</h2>{canManage&&<button className="button primary" onClick={()=>openFlow('LOCATION',null)}>Crear ubicación</button>}</div>{data.locations.map(l=><article key={l.id} className="inv-record"><div><strong>{l.name}</strong><p>{l.staffMemberId?`Atribuida a ${l.professionalName}`:'Compartida'} · {l.active?'Activa':'Inactiva'}</p></div>{canManage&&<div className="inline"><button className="button" onClick={()=>openFlow('LOCATION',null,undefined,l)}>Editar</button><button className="button" onClick={()=>openFlow('ACCESS',null,undefined,l)}>Autorizar acceso</button></div>}</article>)}{!data.locations.length&&<p>Todavía no hay ubicaciones. Creá Barra, Depósito o una ubicación atribuida a un profesional.</p>}</>}
      {view==='HISTORY'&&<>
        <div className="inv-section-head"><h2>{historySku ? data.items.find(i=>i.sku===historySku)?.name ?? 'Historial del artículo' : barber ? 'Mis consumos' : 'Hechos físicos registrados'}</h2><button className="button" onClick={()=>void showHistory(historySku)}>Actualizar</button></div>
        {history.map(m=><article className="inv-history-row" key={m.id}>
          <time dateTime={m.effectiveAt}>{new Date(m.effectiveAt).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</time>
          <div><strong>{kindLabel[m.kind]??'Movimiento registrado'}</strong>
            <p>{m.entries.map(e=>`${data.items.find(i=>i.sku===e.sku)?.name??e.sku}: ${e.delta>0?'+':''}${e.delta} · ${data.locations.find(l=>l.id===e.locationId)?.name??'Ubicación'} · ${e.purpose==='SALE'?'Venta':'Uso interno'}`).join(' → ')}</p>
            <small>{m.actorName} · {m.reason}</small>
            {m.usedByStaffMemberId&&<p>Utilizado por {data.professionals.find(p=>p.id===m.usedByStaffMemberId)?.name??'Profesional'}{!m.attendanceId&&' · Consumo independiente'}</p>}
            {m.attendanceId&&can('attendance.read')&&<Link className="button" href={`/attendance?atencion=${m.attendanceId}`}>Ver atención vinculada</Link>}
            {m.discrepancy&&<p className="inv-warning">Discrepancia conservada</p>}
            {m.correctsId&&<small>Compensa un movimiento anterior</small>}{m.corrected&&<small> · Tiene corrección</small>}
            <details><summary>Trazabilidad</summary><code>Operación {m.operationId}</code><code>Movimiento {m.id}</code>{m.correctsId&&<code>Movimiento original {m.correctsId}</code>}{m.sourceReference&&<code>Referencia {m.sourceReference}</code>}</details>
          </div>
          {canAdjust&&!m.corrected&&m.kind!=='DELIVERY'&&<button className="button" onClick={()=>{setMovement(m);openFlow('CORRECT',null);}}>Corregir</button>}
        </article>)}
        {!history.length&&!historyLoading&&<p>{barber?'Todavía no hay consumos registrados.':'Sin movimientos registrados.'}</p>}
        {historyLoading&&<p role="status">Cargando movimientos…</p>}
        {nextCursor&&<button className="button" disabled={historyLoading} onClick={moreHistory}>Ver más movimientos</button>}
      </>}
      {view==='COUNTS'&&<><div className="inv-section-head"><h2>Observaciones físicas</h2>{canOperate&&<button className="button primary" onClick={()=>openFlow('COUNT',null)}>Contar stock</button>}</div>{data.counts.map(c=><article className="inv-record" key={c.id}><div><strong>{data.items.find(i=>i.sku===c.sku)?.name??c.sku} · {data.locations.find(l=>l.id===c.locationId)?.name}</strong><p>Sistema: {c.referenceQuantity} · Conté: {c.observed} · Diferencia: {c.observed-c.referenceQuantity}</p><small>{c.adjusted?'Recuento confirmado':c.currentVersion!==c.referenceVersion?'Obsoleto: requiere nueva observación':'Observación conservada, sin ajuste automático'}</small></div>{!c.adjusted&&canAdjust&&(c.currentVersion===c.referenceVersion?<button className="button" onClick={()=>openFlow('ADJUST',data.items.find(i=>i.sku===c.sku)??null,c)}>Revisar ajuste</button>:<button className="button" onClick={()=>openFlow('COUNT',data.items.find(i=>i.sku===c.sku)??null,c)}>Revalidar recuento</button>)}</article>)}{!data.counts.length&&<p>Sin recuentos registrados.</p>}</>}
    </div>
    {selected&&!flow&&<InventoryDialog title={selected.name} inspector close={()=>setSelected(null)}><div className="inv-dialog-body">
      {operational ? <>
        <div className="inv-stock-hero">
          <span>Unidades para uso interno</span><strong>{selectedPositions.length ? selectedSupply.available : '—'}</strong>
          {!selectedPositions.length && <StatusPill>Sin saldo registrado</StatusPill>}
          {selectedSupply.discrepancy && <StatusPill tone="danger">Saldo pendiente de revisión</StatusPill>}
        </div>
        <div className="inv-supply-locations"><h3>Existencias por ubicación</h3>
          {selectedPositions.map((position) => {
            const location = activeLocations.find((item) => item.id === position.locationId);
            return <div className="inv-stat" key={position.locationId}>
              <span>{location?.name}<small>{location?.professionalName ? `Atribuida a ${location.professionalName}` : 'Compartida'}</small></span>
              <strong>{position.physical}</strong>
            </div>;
          })}
          {!selectedPositions.length && <p className="inv-muted">Todavía no hay posiciones de uso interno en ubicaciones activas.</p>}
        </div>
      </> : <>
        <p className="inv-muted">{useLabel(selected.use)} · {selected.sku}</p>
        <div className="inv-stock-hero"><span>{selected.criticality==='NO_POSITION'?'Sin posición registrada':selected.physical<0?`Falta conciliar ${Math.abs(selected.physical)} unidad${Math.abs(selected.physical)===1?'':'es'}`:selected.criticality==='LOW'?'Necesita atención':selected.physical===0?'Sin stock':'En stock'}</span><strong>{selected.criticality==='NO_POSITION'?'—':selected.physical}</strong>{selected.criticality==='LOW'&&<p>Falta {selected.shortage} para el mínimo</p>}{selected.physical<0&&<p>El saldo real se conserva. Registrá un recuento para conciliar.</p>}</div>
        <h3>Existencias por ubicación</h3>{data.locations.map(l=>{const ps=data.positions.filter(p=>p.sku===selected.sku&&p.locationId===l.id);return ps.length?<div className="inv-stat" key={l.id}><span>{l.name}<small>{l.professionalName?`Atribuido a ${l.professionalName}`:'Compartido'}</small>{ps[0]?.minimum!==null&&ps[0]?.minimum!==undefined&&<small>Mínimo en esta ubicación: {ps[0].minimum}</small>}</span><strong>{ps.reduce((s,p)=>s+p.physical,0)}</strong></div>:null;})}
        {selected.use==='MIXED'&&<><h3>Destino de uso</h3><div className="inv-stat"><span>Para venta</span><strong>{selected.salePhysical}</strong></div><div className="inv-stat"><span>Uso interno</span><strong>{selected.internalPhysical}</strong></div></>}
        <div className="inv-stat"><span>Comprometido</span><strong>{selected.committed}</strong></div><div className="inv-stat"><span>Disponible para venta</span><strong>{selected.sellable}</strong></div>
        <h3>Datos del artículo</h3><dl className="inv-data"><div><dt>Unidad</dt><dd>{selected.unit}</dd></div><div><dt>Mínimo general</dt><dd>{selected.minimum===null?'Sin configurar':selected.minimum}</dd></div>{selected.priceMinor!==null&&<div><dt>Precio de venta</dt><dd>{money(selected.priceMinor)}</dd></div>}{can('inventory.cost.read')&&<div><dt>Costo de referencia</dt><dd>{selected.costMinor===null?'Sin configurar':money(selected.costMinor)}</dd></div>}<div><dt>Estado</dt><dd>{selected.active?'Activo':'Inactivo'}</dd></div></dl>
        {can('media.manage')&&selected.use!=='INTERNAL'&&<div className="inv-photo">
          <h3>Foto de venta</h3>
          {selected.imageUrl&&<img src={selected.imageUrl} alt={`Foto de ${selected.name}`} width={96} height={96} loading="lazy"/>}
          <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Archivo de foto de venta"/>
          {photoError&&<p className="inv-danger" role="alert">{photoError}</p>}
          <button className="button" disabled={photoBusy} onClick={()=>void uploadSkuPhoto()}>{photoBusy?'Subiendo…':'Subir foto'}</button>
          <p className="inv-muted">Subir la foto no publica el artículo.</p>
        </div>}
      </>}
      {selected.description&&<p>{selected.description}</p>}<div className="inv-detail-actions">{selected.active&&<>{canOperate&&<button className="button primary" onClick={()=>openFlow('RECEIPT')}>Registrar entrada</button>}{can('inventory.consume')&&selected.use!=='SALE'&&<button className="button primary" onClick={()=>openFlow('CONSUME')}>Registrar consumo</button>}{canOperate&&<><button className="button" onClick={()=>openFlow('COUNT')}>Contar stock</button><button className="button" onClick={()=>openFlow('TRANSFER')}>Mover stock</button><button className="button" onClick={()=>openFlow('LOSS')}>Registrar pérdida</button><button className="button" onClick={()=>openFlow('RETURN')}>Devolución física</button><button className="button" onClick={()=>openFlow('ISSUE')}>Salida física</button>{selected.use==='MIXED'&&<button className="button" onClick={()=>openFlow('REALLOCATE')}>Cambiar destino de uso</button>}</>}{canAdjust&&!data.positions.some(p=>p.sku===selected.sku)&&<button className="button" onClick={()=>openFlow('OPENING')}>Registrar stock inicial</button>}</>}
      <button className="button" onClick={()=>void showHistory(selected.sku)}>Historial del artículo</button>{canManage&&<><button className="button" onClick={()=>openFlow('EDIT')}>Editar artículo</button><button className="button" onClick={()=>openFlow('MINIMUM')}>Configurar mínimo</button><button className="button" onClick={()=>openFlow('LIFECYCLE')}>{selected.active?'Desactivar artículo':'Reactivar artículo'}</button>{selected.active&&selected.use!=='INTERNAL'&&<button className="button" disabled={busy} onClick={()=>execute({id:crypto.randomUUID(),path:`/v1/inventory/items/${selected.id}/publish`,method:'POST',body:{expectedRevision:selected.revision,published:!selected.published}})}>{selected.published?'Despublicar':'Publicar'}</button>}</>}</div></div></InventoryDialog>}
    {flow&&draft&&<InventoryDialog title={titles[flow]} close={closeFlow} dirty={dirty} locked={busy||!!pending}>{requestClose=><form onSubmit={submit} className="inv-form" aria-busy={busy}><div className="inv-dialog-body"><fieldset className="inv-fields" disabled={busy||!!pending||loading}>
      {['NEW','EDIT'].includes(flow)?<><Field label="Nombre"><input autoFocus required maxLength={120} value={draft.name} onChange={e=>change({name:e.target.value})}/></Field>{flow==='NEW'&&<><Field label="SKU"><input required maxLength={64} value={draft.sku} onChange={e=>change({sku:e.target.value})}/></Field><Field label="Variante de"><select value={draft.parentId} onChange={e=>change({parentId:e.target.value})}><option value="">Artículo independiente</option>{data.items.filter(i=>!i.parentId&&i.active).map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></Field></>}
        <Field label="Uso"><select value={draft.use} onChange={e=>change({use:e.target.value as Draft['use']})}><option value="SALE">Se vende</option><option value="INTERNAL">Se usa en el local</option><option value="MIXED">Ambas</option></select></Field><Field label="Unidad"><input value="Unidad completa" readOnly/></Field>{draft.use!=='INTERNAL'&&<Field label="Precio de venta (ARS)"><input inputMode="decimal" required value={draft.price} onChange={e=>change({price:e.target.value})}/></Field>}{can('inventory.cost.read')&&<Field label="Costo de referencia (ARS, opcional)"><input inputMode="decimal" value={draft.cost} onChange={e=>change({cost:e.target.value})}/></Field>}{flow==='NEW'&&<Field label="Mínimo inicial (opcional)" help="Este mínimo no crea existencias."><input inputMode="numeric" type="number" min={0} step={1} max={MAX_STOCK} value={draft.minimum} onChange={e=>change({minimum:e.target.value})}/></Field>}<Field label="Categoría (opcional)"><input maxLength={80} value={draft.category} onChange={e=>change({category:e.target.value})}/></Field><Field label="Descripción (opcional)"><textarea maxLength={2000} value={draft.description} onChange={e=>change({description:e.target.value})}/></Field><Field label="Imagen (URL, opcional)"><input type="url" value={draft.imageUrl} onChange={e=>change({imageUrl:e.target.value})}/></Field>{data.items.some(i=>i.name.toLowerCase()===draft.name.toLowerCase()&&i.id!==selected?.id)&&<p className="inv-warning">Ya existe un artículo con ese nombre. Revisá si es una variante.</p>}<p className="inv-muted">Crear un artículo no crea stock. Podés registrar el recuento inicial después.</p></>
      :flow==='LOCATION'?<><Field label="Nombre de la ubicación"><input autoFocus required value={draft.name} onChange={e=>change({name:e.target.value})}/></Field><Field label="Atribución física"><select value={draft.staffMemberId} onChange={e=>change({staffMemberId:e.target.value})}><option value="">Compartida</option>{data.professionals.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>{editLocation&&<label className="check-row"><input type="checkbox" checked={draft.active} onChange={e=>change({active:e.target.checked})}/>Ubicación activa</label>}</>
      :flow==='ACCESS'?<><p>Este permiso permite consumir desde {editLocation?.name}. La atribución física permanece intacta.</p><Field label="Profesional autorizado"><select required value={draft.staffMemberId} onChange={e=>change({staffMemberId:e.target.value})}><option value="">Elegir profesional</option>{data.professionals.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Acceso"><select value={draft.allowed?'YES':'NO'} onChange={e=>change({allowed:e.target.value==='YES'})}><option value="YES">Autorizar</option><option value="NO">Revocar</option></select></Field></>
      :flow==='MINIMUM'?<><p>{selected?.name}</p><Field label="Alcance"><select value={draft.lines[0]!.locationId} onChange={e=>changeLine(0,{locationId:e.target.value})}><option value="">Total del artículo</option>{data.locations.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></Field><Field label="Mínimo de unidades" help="Vacío: sin configurar. Cero es un mínimo configurado."><input inputMode="numeric" value={draft.minimum} onChange={e=>change({minimum:e.target.value})}/></Field></>
      :['CORRECT','LIFECYCLE','ADJUST'].includes(flow)?<><p>{flow==='CORRECT'?'Se agregará un movimiento que compensa todas las unidades del original. El historial se conserva.':flow==='ADJUST'?`Sistema: ${count?.referenceQuantity} · Conté: ${count?.observed} · Ajuste: ${(count?.observed??0)-(count?.referenceQuantity??0)}`:`${selected?.active?'Desactivar':'Reactivar'} ${selected?.name}. Se conservan la identidad, las existencias y el historial.`}</p></>
      :<>
        {flow==='OPENING'&&<p className="inv-info">Este conteo registra lo que ya existe. No crea una compra ni un gasto.</p>}
        {draft.lines.map((line,index)=><fieldset className="inv-line" key={index}><legend>{draft.lines.length>1?`Artículo ${index+1}`:'Existencias de origen'}</legend><Field label="Artículo"><select required value={line.sku} onChange={e=>{const i=data.items.find(i=>i.sku===e.target.value);changeLine(index,{sku:e.target.value,purpose:flow==='CONSUME'||i?.use==='INTERNAL'?'INTERNAL':'SALE'});}}><option value="">Elegir artículo</option>{data.items.filter(i=>i.active&&(flow!=='CONSUME'||i.use!=='SALE')).map(i=><option key={i.id} value={i.sku}>{i.name} · {i.sku}</option>)}</select></Field><Field label="Ubicación"><select required value={line.locationId} onChange={e=>changeLine(index,{locationId:e.target.value})}><option value="">Elegir ubicación</option>{data.locations.filter(l=>l.active).map(l=><option key={l.id} value={l.id}>{l.name}{l.professionalName?` · ${l.professionalName}`:''}</option>)}</select></Field>{flow!=='CONSUME'&&<Field label="Destino de uso"><select value={line.purpose} onChange={e=>changeLine(index,{purpose:e.target.value as DraftLine['purpose']})}>{data.items.find(i=>i.sku===line.sku)?.use!=='INTERNAL'&&<option value="SALE">Para venta</option>}{data.items.find(i=>i.sku===line.sku)?.use!=='SALE'&&<option value="INTERNAL">Uso interno</option>}</select></Field>}{flow!=='COUNT'&&<Field label={flow==='OPENING'?'Cantidad contada':'Cantidad (unidades completas)'}><input required inputMode="numeric" type="number" min={1} max={MAX_STOCK} step={1} value={line.quantity} onChange={e=>changeLine(index,{quantity:e.target.value})}/></Field>}<p className="inv-muted">Sistema: {linePosition(line)?.physical??0} unidades · versión {linePosition(line)?.version??0}</p>{draft.lines.length>1&&<button className="button" type="button" onClick={()=>change({lines:draft.lines.filter((_,i)=>i!==index)})}>Quitar artículo</button>}</fieldset>)}
        {['RECEIPT','OPENING'].includes(flow)&&<button type="button" className="button" onClick={()=>change({lines:[...draft.lines,{...draft.lines[0]!,quantity:'1'}]})}><Plus size={16}/>Agregar artículo</button>}
        {flow==='RECEIPT'&&<div className="inv-info"><strong>Información de la compra</strong><p>Sin asociar</p><small>Podés registrar la entrada aunque el gasto todavía no esté cargado.</small></div>}
        {flow==='TRANSFER'&&<Field label="Hacia"><select required value={draft.destinationLocationId} onChange={e=>change({destinationLocationId:e.target.value})}><option value="">Elegir destino</option>{data.locations.filter(l=>l.active&&l.id!==draft.lines[0]!.locationId).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>}
        {flow==='REALLOCATE'&&<Field label="Hacia"><select value={draft.destinationPurpose} onChange={e=>change({destinationPurpose:e.target.value as Draft['destinationPurpose']})}><option value="SALE">Para venta</option><option value="INTERNAL">Uso interno</option></select></Field>}
        {flow==='COUNT'&&<Field label="Cantidad contada"><input required type="number" min={0} max={MAX_STOCK} step={1} inputMode="numeric" value={draft.observed} onChange={e=>change({observed:e.target.value})}/></Field>}
        {flow==='CONSUME'&&<><Field label="Profesional que utilizó el material"><select required value={draft.usedByStaffMemberId} onChange={e=>change({usedByStaffMemberId:e.target.value,attendanceId:''})}>{data.professionals.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Atención vinculada"><select value={draft.attendanceId} onChange={e=>change({attendanceId:e.target.value})}><option value="">Consumo operativo independiente</option>{draft.attendanceId&&!attendances.some(a=>a.id===draft.attendanceId)&&<option value={draft.attendanceId}>{attendanceError?'Atención vinculada · datos sin cargar':'Consultando atención…'}</option>}{attendances.filter(a=>a.attendedByStaffMemberId===draft.usedByStaffMemberId).map(a=><option key={a.id} value={a.id}>{new Date(a.startedAt).toLocaleString('es-AR')} · {a.contact.name??'Cliente'} · {attendanceStatus[a.status]}</option>)}</select></Field>{attendanceError&&<p className="inv-warning" role="status">{attendanceError}</p>}<p className="inv-info">Si el saldo digital es insuficiente, se registrará el consumo y quedará una discrepancia para revisar.</p></>}
        {['RETURN','ISSUE'].includes(flow)&&<Field label="Referencia del hecho físico"><input required value={draft.sourceReference} onChange={e=>change({sourceReference:e.target.value})}/></Field>}
        {flow==='RETURN'&&<><label className="check-row"><input required type="checkbox" checked={draft.fitForUse} onChange={e=>change({fitForUse:e.target.checked})}/>Las unidades están aptas para volver al stock</label><p>Esto registra la devolución física. No devuelve dinero automáticamente.</p></>}
        <Field label="Fecha y hora del hecho"><input type="datetime-local" required value={draft.effectiveAt} onChange={e=>change({effectiveAt:e.target.value})}/></Field>
      </>}
      {!['NEW','EDIT','LOCATION','ACCESS','MINIMUM'].includes(flow)&&<Field label={flow==='CONSUME'?'Motivo o contexto operativo':'Motivo'}><textarea required minLength={3} maxLength={1000} value={draft.reason} onChange={e=>change({reason:e.target.value})}/></Field>}
      {preview&&<div className="inv-preview" role="status"><h3>Revisá antes de confirmar</h3>
        {['NEW','EDIT'].includes(flow)?<p>{draft.name} · {useLabel(draft.use)}{draft.price?` · ${money(toMinor(draft.price)??0)}`:''}</p>
        :flow==='MINIMUM'?<p>Mínimo: {draft.minimum.trim()===''?'Sin configurar':draft.minimum} · {data.locations.find(l=>l.id===draft.lines[0]!.locationId)?.name??'Total del artículo'}</p>
        :flow==='LOCATION'?<p>{draft.name} · {draft.staffMemberId?data.professionals.find(p=>p.id===draft.staffMemberId)?.name:'Compartida'} · {draft.active?'Activa':'Inactiva'}</p>
        :flow==='ACCESS'?<p>{draft.allowed?'Autorizar':'Revocar'} acceso de {data.professionals.find(p=>p.id===draft.staffMemberId)?.name} a {editLocation?.name}</p>
        :flow==='LIFECYCLE'?<p>{selected?.active?'Desactivar':'Reactivar'} {selected?.name}. El stock y el historial se conservan.</p>
        :flow==='CORRECT'?<p>Compensar {movement?.entries.map(e=>`${e.sku}: ${-e.delta}`).join(' · ')}. El movimiento original se conserva.</p>
        :flow==='ADJUST'?<p>{count?.referenceQuantity} → {count?.observed} unidades. Se verifica la versión {count?.referenceVersion} antes de confirmar.</p>
        :draft.lines.map((l,i)=>{const p=linePosition(l)?.physical??0;const n=Number(l.quantity)||0;const after=flow==='COUNT'?Number(draft.observed):['LOSS','CONSUME','TRANSFER','REALLOCATE','ISSUE'].includes(flow)?p-n:p+n;return <p key={i}>{data.items.find(it=>it.sku===l.sku)?.name}: {p} <ArrowRight size={14}/> {after} unidades</p>;})}
        {['TRANSFER','REALLOCATE'].includes(flow)&&<p>Total físico constante. Se agregan las mismas unidades en el destino.</p>}
        {flow==='COUNT'&&<p>Este paso conserva una observación. El ajuste requiere confirmación autorizada posterior.</p>}
        <small>La operación se registra una sola vez y conserva su auditoría.</small></div>}
      </fieldset>{formError&&<div className="inv-form-error" role="alert">{formError}{formError.includes('cambió')&&<button className="button" type="button" onClick={async()=>{if(await refresh())setFormError('');setPreview(false);}}>Actualizar y revisar</button>}</div>}
      {pending&&<div className="inv-detail-actions"><button type="button" className="button" disabled={busy} onClick={reconcile}>Consultar estado</button>{canReplay&&<button type="button" className="button primary" disabled={busy||offline} onClick={()=>execute(pending)}>Reenviar operación original</button>}</div>}
      </div><footer className="inv-flow-footer"><button type="button" className="button" disabled={busy||!!pending} onClick={requestClose}>Cancelar</button><button className="button primary" type="submit" disabled={busy||!!pending||offline||loading}>{busy?'Procesando…':preview?flow==='NEW'?'Crear artículo':flow==='OPENING'?'Registrar stock inicial':flow==='COUNT'?'Guardar observación':flow==='REALLOCATE'?`Pasar a ${draft.destinationPurpose==='SALE'?'venta':'uso interno'}`:'Confirmar operación':'Revisar operación'}</button></footer></form>}</InventoryDialog>}
  </section>;
}
