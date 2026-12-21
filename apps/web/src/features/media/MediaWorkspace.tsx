"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, EmptyState, ErrorState, Field, LoadingState, StatusPill, SuccessState } from "@youngkingz/ui";
import { useStaffAccess } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_MAX_BYTES, MEDIA_MAX_PUBLISHED_WORKS, mediaMimeTypes } from "@youngkingz/contracts";
import { cropImage, fileChecksum, imageDimensions, mediaApi, type PortfolioItem, type Presentation } from "./api";
import "./media.css";

/**
 * TP25 · REV-C04.01/05 · Presentación comercial (Owner) y portfolio (Barber propio).
 *
 * Subir NO publica: el archivo pasa por reserva de cuota → URL firmada →
 * finalize (derivada sin EXIF) → trabajo en BORRADOR. Publicar/despublicar,
 * ordenar y retirar son comandos revisados por separado. Sólo contenido real
 * autorizado; Reception/Client no acceden (capability en servidor y en UI).
 */

const ACCEPTED = mediaMimeTypes.join(",");

export function MediaWorkspace() {
  const access = useStaffAccess()?.context;
  const canManage = access?.capabilities.includes("media.manage") ?? false;
  const canSelf = access?.capabilities.includes("media.self.manage") ?? false;

  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioItem[] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ title: "", altText: "" });
  const [presentationDraft, setPresentationDraft] = useState({ tagline: "", locationLabel: "", publicPhone: "", publicWhatsapp: "", publicInstagram: "" });
  const workFile = useRef<HTMLInputElement>(null);
  const coverFile = useRef<HTMLInputElement>(null);
  // Previsualización + recorte elegido (se aplica antes de subir).
  const [workPreview, setWorkPreview] = useState<{ url: string; aspect: string } | null>(null);
  const [coverPreview, setCoverPreview] = useState<{ url: string; aspect: string } | null>(null);

  function previewFile(input: HTMLInputElement | null, setter: (value: { url: string; aspect: string } | null) => void) {
    const file = input?.files?.[0];
    if (!file) { setter(null); return; }
    if (!mediaMimeTypes.includes(file.type as typeof mediaMimeTypes[number])) { setError("Usá una imagen JPEG, PNG o WebP."); input.value = ""; setter(null); return; }
    if (file.size > MEDIA_MAX_BYTES) { setError("La imagen supera 5 MB."); input.value = ""; setter(null); return; }
    setError("");
    setter({ url: URL.createObjectURL(file), aspect: "original" });
  }

  const ASPECTS: Record<string, number | null> = { original: null, "1:1": 1, "4:5": 4 / 5, "16:9": 16 / 9 };

  const load = useCallback(async () => {
    setError("");
    try {
      const [works, business] = await Promise.all([
        mediaApi.portfolio(),
        canManage ? mediaApi.presentation() : Promise.resolve(null),
      ]);
      setPortfolio(works.items);
      if (business) {
        setPresentation(business);
        setPresentationDraft({
          tagline: business.tagline ?? "", locationLabel: business.locationLabel ?? "",
          publicPhone: business.publicPhone ?? "", publicWhatsapp: business.publicWhatsapp ?? "",
          publicInstagram: business.publicInstagram ?? "",
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos cargar la presentación.");
    }
  }, [canManage]);
  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try { await action(); setMessage(success); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No pudimos completar la operación."); }
    finally { setBusy(false); }
  }

  /** Subida completa: recorte elegido → metadata real → cuota → Storage privado → finalize. */
  async function uploadFile(rawFile: File, kind: "WORK" | "COVER", aspect: string) {
    const file = await cropImage(rawFile, ASPECTS[aspect] ?? null);
    if (!mediaMimeTypes.includes(file.type as typeof mediaMimeTypes[number])) throw new Error("Usá una imagen JPEG, PNG o WebP.");
    if (file.size > MEDIA_MAX_BYTES) throw new Error("La imagen supera 5 MB.");
    const [{ width, height }, checksum] = await Promise.all([imageDimensions(file), fileChecksum(file)]);
    const asset = await mediaApi.reserve({
      kind, mimeType: file.type, bytes: file.size, width, height, checksumSha256: checksum,
      ...(kind === "WORK" ? { staffMemberId: access?.staffMemberId } : {}),
    });
    const intent = await mediaApi.uploadIntent(asset.id);
    const uploaded = await createClient().storage.from("media").uploadToSignedUrl(intent.path, intent.token, file, { contentType: file.type });
    if (uploaded.error) throw new Error("No pudimos subir el archivo.");
    return { assetId: asset.id, finalized: await mediaApi.finalize(asset.id) };
  }

  async function addWork(event: React.FormEvent) {
    event.preventDefault();
    const file = workFile.current?.files?.[0];
    if (!file) return setError("Elegí un archivo primero.");
    if (!draft.title.trim() || !draft.altText.trim()) return setError("Agregá título y texto alternativo.");
    await run(async () => {
      const { assetId } = await uploadFile(file, "WORK", workPreview?.aspect ?? "original");
      await mediaApi.createWork({ assetId, title: draft.title.trim(), altText: draft.altText.trim() });
      setDraft({ title: "", altText: "" });
      if (workFile.current) workFile.current.value = "";
      setWorkPreview(null);
    }, "Trabajo guardado como borrador. Todavía no es público.");
  }

  async function updateCover(event: React.FormEvent) {
    event.preventDefault();
    const file = coverFile.current?.files?.[0];
    if (!file || !presentation) return setError("Elegí un archivo primero.");
    await run(async () => {
      const { assetId } = await uploadFile(file, "COVER", coverPreview?.aspect ?? "original");
      await mediaApi.updatePresentation({ expectedVersion: presentation.version, coverAssetId: assetId });
      if (coverFile.current) coverFile.current.value = "";
      setCoverPreview(null);
    }, "Portada actualizada.");
  }

  async function savePresentation(event: React.FormEvent) {
    event.preventDefault();
    if (!presentation) return;
    await run(async () => {
      await mediaApi.updatePresentation({
        expectedVersion: presentation.version,
        tagline: presentationDraft.tagline.trim() || null,
        locationLabel: presentationDraft.locationLabel.trim() || null,
        publicPhone: presentationDraft.publicPhone.trim() || null,
        publicWhatsapp: presentationDraft.publicWhatsapp.trim() || null,
        publicInstagram: presentationDraft.publicInstagram.trim() || null,
      });
    }, "Presentación guardada.");
  }

  function move(item: PortfolioItem, direction: -1 | 1) {
    void run(async () => {
      // Intercambio transaccional en servidor (una sola operación revisada).
      await mediaApi.moveWork(item.id, { expectedRevision: item.revision, direction: direction === -1 ? "UP" : "DOWN" });
    }, "Orden actualizado.");
  }

  if (!canManage && !canSelf) return <div className="content"><ErrorState title="Acceso restringido" message="La presentación y el portfolio son del equipo autorizado." /></div>;

  return <div className="content media-workspace">
    <header className="page-header"><div>
      <p className="eyebrow">Presentación</p>
      <h1 className="page-title">{canManage ? "Presentación y portfolio" : "Mi portfolio"}</h1>
      <p>{canManage ? "Portada, datos públicos y trabajos del negocio. Publicar no es lo mismo que subir." : "Tu retrato y tus trabajos. Podés publicar sin cola de aprobación; el Dueño puede retirar."}</p>
    </div></header>

    {error && <ErrorState title="No se pudo completar" message={error} />}
    {message && <SuccessState title="Operación registrada" message={message} />}

    {canManage && presentation && <section className="media-section" aria-labelledby="media-presentation">
      <h2 id="media-presentation">Datos comerciales públicos</h2>
      <form className="stack" onSubmit={savePresentation}>
        <Field label="Frase corta (tagline)" value={presentationDraft.tagline} onChange={(event) => setPresentationDraft((value) => ({ ...value, tagline: event.target.value }))} />
        <Field label="Ubicación" value={presentationDraft.locationLabel} onChange={(event) => setPresentationDraft((value) => ({ ...value, locationLabel: event.target.value }))} />
        <Field label="Teléfono público" value={presentationDraft.publicPhone} onChange={(event) => setPresentationDraft((value) => ({ ...value, publicPhone: event.target.value }))} />
        <Field label="WhatsApp público" value={presentationDraft.publicWhatsapp} onChange={(event) => setPresentationDraft((value) => ({ ...value, publicWhatsapp: event.target.value }))} />
        <Field label="Instagram" value={presentationDraft.publicInstagram} onChange={(event) => setPresentationDraft((value) => ({ ...value, publicInstagram: event.target.value }))} />
        <Button disabled={busy}>Guardar datos públicos</Button>
      </form>
      <form className="stack" onSubmit={updateCover}>
        <Field label="Portada (imagen)"><input ref={coverFile} type="file" accept={ACCEPTED} onChange={() => previewFile(coverFile.current, setCoverPreview)} /></Field>
        {coverPreview && <div className="media-preview">
          <img src={coverPreview.url} alt="Previsualización de la portada elegida" />
          <Field label="Encuadre"><select value={coverPreview.aspect} onChange={(event) => setCoverPreview((value) => value ? { ...value, aspect: event.target.value } : value)}>
            {Object.keys(ASPECTS).map((aspect) => <option key={aspect} value={aspect}>{aspect === "original" ? "Original" : aspect}</option>)}
          </select></Field>
        </div>}
        {presentation.coverUrl && <img className="media-cover-preview" src={presentation.coverUrl} alt="Portada actual del negocio" />}
        <p className="muted">Versión actual: {presentation.version}. La portada se publica al guardarla.</p>
        <Button variant="secondary" disabled={busy}>Subir portada</Button>
      </form>
    </section>}

    <section className="media-section" aria-labelledby="media-works">
      <h2 id="media-works">Trabajos</h2>
      <form className="stack" onSubmit={addWork}>
        <Field label="Imagen del trabajo"><input ref={workFile} type="file" accept={ACCEPTED} onChange={() => previewFile(workFile.current, setWorkPreview)} /></Field>
        {workPreview && <div className="media-preview">
          <img src={workPreview.url} alt="Previsualización del trabajo elegido" />
          <Field label="Encuadre"><select value={workPreview.aspect} onChange={(event) => setWorkPreview((value) => value ? { ...value, aspect: event.target.value } : value)}>
            {Object.keys(ASPECTS).map((aspect) => <option key={aspect} value={aspect}>{aspect === "original" ? "Original" : aspect}</option>)}
          </select></Field>
        </div>}
        <Field label="Título" value={draft.title} maxLength={120} onChange={(event) => setDraft((value) => ({ ...value, title: event.target.value }))} />
        <Field label="Texto alternativo" value={draft.altText} maxLength={200} onChange={(event) => setDraft((value) => ({ ...value, altText: event.target.value }))} />
        <p className="muted">Subir guarda un borrador privado. Publicar es un paso aparte.</p>
        <Button disabled={busy}>Subir trabajo</Button>
      </form>

      {portfolio === null ? <LoadingState label="Cargando trabajos…" />
        : portfolio.length === 0 ? <EmptyState title="Sin trabajos" detail={canManage ? "Subí el primer trabajo del equipo." : "Subí tu primer trabajo."} />
        : <ul className="media-grid">{portfolio.map((item) => <li key={item.id} className="media-card">
          <div className="media-card-main">
            <strong>{item.title}</strong>
            <small>{item.altText} · {item.width}×{item.height} · {Math.round(item.bytes / 1024)} KB</small>
          </div>
          <StatusPill tone={item.published ? "positive" : "neutral"}>{item.published ? "Publicado" : "Borrador"}</StatusPill>
          <div className="media-card-actions">
            <Button variant="ghost" disabled={busy} onClick={() => void run(async () => {
              await mediaApi.updateWork(item.id, { expectedRevision: item.revision, published: !item.published });
            }, item.published ? "Trabajo despublicado." : "Trabajo publicado.")}>
              {item.published ? "Despublicar" : "Publicar"}
            </Button>
            <Button variant="ghost" aria-label={`Subir ${item.title}`} disabled={busy || item.sortOrder === 0} onClick={() => move(item, -1)}>↑</Button>
            <Button variant="ghost" aria-label={`Bajar ${item.title}`} disabled={busy} onClick={() => move(item, 1)}>↓</Button>
          </div>
        </li>)}</ul>}
      <p className="muted">Máximo {MEDIA_MAX_PUBLISHED_WORKS} trabajos publicados por profesional.</p>
    </section>
  </div>;
}
