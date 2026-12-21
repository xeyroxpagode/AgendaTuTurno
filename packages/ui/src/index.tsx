"use client";

import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type AriaAttributes, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ModalSurface } from "./interaction";
export { ModalSurface, QuantityStepper } from "./interaction";
export { useViewTransition } from "./view-transition";
/**
 * PRIME L02 · Primitivas compartidas.
 * Contrato estable: las firmas históricas (Button, Field, StatusPill, EmptyState)
 * se conservan. Los props nuevos son opcionales y no alteran el comportamiento
 * de los 46 features existentes. Los estados visuales viven en globals.css.
 */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "default" | "compact";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Alias semántico de las clases históricas. Por defecto `primary`. */
  variant?: ButtonVariant;
  /** `compact` sólo cuando la densidad lo justifica; el mínimo táctil se mantiene. */
  size?: ButtonSize;
  /** Expone `aria-busy` y deshabilita la repetición mientras se procesa. */
  loading?: boolean;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: "",
  secondary: "secondary",
  ghost: "ghost",
  danger: "danger",
};

export function Button({
  className = "",
  variant = "primary",
  size = "default",
  loading = false,
  disabled,
  children,
  type,
  ...props
}: ButtonProps) {
  const classes = [
    "yk-button",
    size === "compact" ? "yk-button-compact" : "",
    variantClass[variant],
    className,
  ].filter(Boolean).join(" ");
  return (
    <button
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      type={type}
      {...props}
    >
      {loading ? <span className="yk-button-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  children?: ReactNode;
}

export function Field({ label, error, hint, children, id, className = "", ...props }: FieldProps) {
  const generatedId = useId();
  const child = isValidElement<AriaAttributes & { id?: string }>(children)
    && (children.type === "select" || children.type === "textarea" || children.type === "input") ? children : null;
  const inputId = child?.props.id ?? id ?? generatedId;
  const describedBy = [hint && !error && `${inputId}-hint`, error && `${inputId}-error`, props["aria-describedby"], child?.props["aria-describedby"]]
    .filter(Boolean).join(" ") || undefined;
  const accessibility = {
    id: inputId,
    "aria-invalid": error ? true : child?.props["aria-invalid"] ?? props["aria-invalid"],
    "aria-describedby": describedBy,
  };
  return (
    <label className={`yk-field ${className}`} htmlFor={children && !child ? undefined : inputId}>
      <span>{label}</span>
      {child ? cloneElement(child, accessibility) : children ?? <input {...props} {...accessibility} />}
      {hint && !error ? <small id={`${inputId}-hint`} className="yk-field-hint">{hint}</small> : null}
      {error ? <small id={`${inputId}-error`} className="field-error" role="alert">{error}</small> : null}
    </label>
  );
}

/* ─── REV-S03.01 · SearchField: búsqueda de una línea con lupa y limpieza ─── */
export interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
}
export function SearchField({ label, value, onChange, onClear, placeholder, disabled = false, className = "", inputRef }: SearchFieldProps) {
  const id = useId();
  return (
    <div className={`yk-search ${className}`.trim()} role="search">
      <svg className="yk-search-icon" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <label className="sr-only" htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button type="button" className="yk-search-clear" aria-label="Limpiar búsqueda"
          onClick={() => { onChange(""); onClear?.(); inputRef?.current?.focus(); }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      ) : null}
    </div>
  );
}

export interface StatusPillProps {
  children: ReactNode;
  tone?: "neutral" | "positive" | "warning" | "danger";
  /** Texto accesible cuando el color no basta para distinguir el estado. */
  label?: string;
}

export function StatusPill({ children, tone = "neutral", label }: StatusPillProps) {
  return (
    <span className={`yk-pill yk-pill-${tone}`} aria-label={label}>
      <span className="yk-pill-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="yk-empty" role="status">
      <h2>{title}</h2>
      <p>{detail}</p>
      {action ? <div className="yk-empty-action">{action}</div> : null}
    </div>
  );
}

/* ─── R02.2 · IconButton: acción icónica con nombre accesible y área táctil ─── */
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Nombre accesible del icono (obligatorio). */
  label: string;
  variant?: "default" | "ghost";
  disabled?: boolean;
  loading?: boolean;
}

export function IconButton({ label, variant = "ghost", disabled = false, loading = false, className = "", children, ...props }: IconButtonProps) {
  const classes = ["yk-icon-button", variant === "ghost" ? "yk-icon-button--ghost" : "", className].filter(Boolean).join(" ");
  return (
    <button
      className={classes}
      disabled={disabled || loading}
      aria-label={label}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="yk-button-spinner" aria-hidden="true" /> : children}
    </button>
  );
}

/* ─── R02.4 · SegmentedControl: selector segmentado con indicador deslizador ─── */
export interface SegmentedOption { value: string; label: string; icon?: ReactNode; disabled?: boolean }

interface SegmentedControlBaseProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
}
export type SegmentedControlProps = SegmentedControlBaseProps & (
  | { mode?: "radio"; options: SegmentedOption[]; activation?: never }
  | { mode: "tabs"; options: (SegmentedOption & { panelId: string })[]; activation?: "automatic" | "manual" }
);

export function SegmentedControl({ options, value, onValueChange, label, mode = "radio", activation = "automatic" }: SegmentedControlProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null);
  const [settled, setSettled] = useState(false);
  const [focusedValue, setFocusedValue] = useState<string | null>(null);
  // REV-S02.02 · Indicador de contenido oculto cuando el selector excede el ancho.
  const [overflow, setOverflow] = useState({ start: false, end: false });

  const updateOverflow = useCallback(() => {
    const container = viewport.current;
    if (!container) return;
    const max = container.scrollWidth - container.clientWidth;
    const start = container.scrollLeft > 1;
    const end = max > 1 && container.scrollLeft < max - 1;
    setOverflow((current) => current.start === start && current.end === end ? current : { start, end });
  }, []);

  function reveal(button: HTMLButtonElement) {
    const container = viewport.current;
    if (!container) return;
    const bounds = container.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    if (box.left < bounds.left) container.scrollLeft -= bounds.left - box.left;
    else if (box.right > bounds.right) container.scrollLeft += box.right - bounds.right;
  }

  const measure = useCallback(() => {
    const root = track.current;
    if (viewport.current) root?.style.setProperty("--segment-max-width", `${Math.max(44, viewport.current.clientWidth - 8)}px`);
    const selected = buttons.current.get(value);
    if (!root || !selected) { setThumb(null); return; }
    const rootBox = root.getBoundingClientRect();
    const box = selected.getBoundingClientRect();
    if (!box.width) { setThumb(null); return; }
    const next = { x: box.left - rootBox.left, width: box.width };
    setThumb((current) => current && Math.abs(current.x - next.x) < 0.5 && Math.abs(current.width - next.width) < 0.5 ? current : next);
  }, [value]);

  useLayoutEffect(() => { measure(); updateOverflow(); }, [measure, options, updateOverflow]);
  useEffect(() => {
    const root = track.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { measure(); updateOverflow(); });
    observer.observe(root);
    if (viewport.current) observer.observe(viewport.current);
    buttons.current.forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [measure, options, updateOverflow]);
  useEffect(() => {
    if (thumb && !settled) setSettled(true);
  }, [settled, thumb]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = options.filter((option) => !option.disabled);
    if (!enabled.length) return;
    const focused = enabled.findIndex((option) => buttons.current.get(option.value) === event.target);
    const current = focused >= 0 ? focused : enabled.findIndex((option) => option.value === value);
    let next = current;
    if (event.key === "ArrowRight" || (mode === "radio" && event.key === "ArrowDown")) next = (current + 1) % enabled.length;
    else if (event.key === "ArrowLeft" || (mode === "radio" && event.key === "ArrowUp")) next = current < 0 ? enabled.length - 1 : (current - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else return;
    event.preventDefault();
    const nextValue = enabled[next]?.value;
    if (!nextValue) return;
    if (mode !== "tabs" || activation !== "manual") onValueChange(nextValue);
    buttons.current.get(nextValue)?.focus();
  }

  // El valor sigue siendo del consumidor: no inventar selección si se retira
  // una opción. Sí conservar una entrada recuperable mediante Tab.
  const entryValue = (mode === "tabs" ? options.find((option) => option.value === focusedValue && !option.disabled)?.value : undefined)
    ?? options.find((option) => option.value === value && !option.disabled)?.value
    ?? options.find((option) => !option.disabled)?.value;

  return (
    <div ref={viewport} className="yk-segmented-control"
      data-overflow-start={overflow.start}
      data-overflow-end={overflow.end}
      onScroll={updateOverflow}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setFocusedValue(null);
      }}>
    <div ref={track} className="yk-segment-track" role={mode === "tabs" ? "tablist" : "radiogroup"} aria-label={label} onKeyDown={onKeyDown}
      style={thumb ? { "--seg-x": `${thumb.x}px`, "--seg-w": `${thumb.width}px` } as CSSProperties : undefined}>
      {thumb ? <span className="yk-segment-thumb" data-settled={settled} aria-hidden="true" /> : null}
      {options.map((option) => {
        const pressed = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => { if (node) buttons.current.set(option.value, node); else buttons.current.delete(option.value); }}
            type="button"
            className={`yk-segment ${pressed ? "yk-segment--pressed" : ""}`}
            role={mode === "tabs" ? "tab" : "radio"}
            id={mode === "tabs" && "panelId" in option ? `${option.panelId}-tab` : undefined}
            aria-controls={mode === "tabs" && "panelId" in option ? String(option.panelId) : undefined}
            aria-selected={mode === "tabs" ? pressed : undefined}
            aria-checked={mode === "radio" ? pressed : undefined}
            tabIndex={option.value === entryValue ? 0 : -1}
            disabled={option.disabled}
            onFocus={(event) => { setFocusedValue(option.value); reveal(event.currentTarget); }}
            onClick={() => onValueChange(option.value)}
          >
            {option.icon}
            <span className="yk-segment-label">{option.label}</span>
          </button>
        );
      })}
      {thumb && <span className="yk-segment-ink" data-settled={settled} aria-hidden="true">
        {options.map((option) => <span key={option.value} className="yk-segment yk-segment-ink-cell">{option.icon}<span className="yk-segment-label">{option.label}</span></span>)}
      </span>}
    </div>
    </div>
  );
}

/* ─── R02.6 · Toggle: cambio de estado binario claramente identificable ─── */
export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}
export function Toggle({ label, checked, onChange, disabled = false, className = "" }: ToggleProps) {
  const classes = ["yk-toggle", className].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      className={classes}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => { if (!disabled) onChange(!checked); }}
    >
      <span className="yk-toggle-thumb" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

/* ─── R02.7 · EntitySelector: elección de una entidad con búsqueda y disponibilidad ─── */
export interface EntityOption { id: string; label: string; subtitle?: string; disabled?: boolean }
export interface EntitySelectorProps {
  label: string;
  options: EntityOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}
export function EntitySelector({ label, options, value, onChange, disabled = false, placeholder = "Seleccionar…", className = "" }: EntitySelectorProps) {
  const classes = ["yk-entity-selector", className].filter(Boolean).join(" ");
  return (
    <fieldset className={classes} disabled={disabled}>
      <legend className="yk-entity-label">{label}</legend>
      <div className="yk-entity-options" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`yk-entity-option ${option.id === value ? "yk-entity-option--selected" : ""} ${option.disabled ? "yk-entity-option--disabled" : ""}`}
            role="radio"
            aria-checked={option.id === value}
            disabled={option.disabled || disabled}
            onClick={() => { if (!option.disabled && !disabled) onChange(option.id); }}
          >
            <span className="yk-entity-option-label">{option.label}</span>
            {option.subtitle ? <small className="yk-entity-option-subtitle">{option.subtitle}</small> : null}
          </button>
        ))}
        {options.length === 0 ? <span className="yk-entity-placeholder">{placeholder}</span> : null}
      </div>
    </fieldset>
  );
}

/* ─── R02.8 · EntityRow: fila de entidad con jerarquía clara ─── */
export interface EntityRowProps {
  label: string;
  subtitle?: string;
  trailing?: ReactNode;
  onSelect?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  className?: string;
}
export function EntityRow({ label, subtitle, trailing, onSelect, disabled = false, className = "" }: EntityRowProps) {
  const classes = ["yk-entity-row", disabled ? "yk-entity-row--disabled" : "", className].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      className={classes}
      disabled={disabled}
      onClick={onSelect}
    >
      <div className="yk-entity-copy"><strong>{label}</strong>{subtitle ? <small>{subtitle}</small> : null}</div>
      {trailing ? <span className="yk-entity-trailing">{trailing}</span> : null}
    </button>
  );
}

/* ─── R02.9 · SelectionRow: fila para elegir una entidad ─── */
export interface SelectionRowProps {
  label: string;
  subtitle?: string;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  className?: string;
}
export function SelectionRow({ label, subtitle, selected, onSelect, disabled = false, className = "" }: SelectionRowProps) {
  const classes = ["yk-selection-row", selected ? "yk-selection-row--selected" : "", disabled ? "yk-selection-row--disabled" : "", className].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      className={classes}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="yk-selection-copy"><strong>{label}</strong>{subtitle ? <small>{subtitle}</small> : null}</span>
      <span className="yk-selection-mark" aria-hidden="true">{selected ? "✓" : ""}</span>
    </button>
  );
}

/* ─── R02.10 · ActionRow: acción contextual sobre una entidad ─── */
export interface ActionRowProps {
  label: string;
  onAction: () => void;
  variant?: "default" | "danger" | "ghost";
  disabled?: boolean;
  className?: string;
}
export function ActionRow({ label, onAction, variant = "default", disabled = false, className = "" }: ActionRowProps) {
  const classes = ["yk-action-row", `yk-action-row--${variant}`, disabled ? "yk-action-row--disabled" : "", className].filter(Boolean).join(" ");
  return (
    <button type="button" className={classes} disabled={disabled} onClick={onAction}>
      <span className="yk-action-copy">{label}</span>
    </button>
  );
}

/* ─── R02.11 · SectionHeader: organización de sección ─── */
export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}
export function SectionHeader({ title, subtitle, action, className = "" }: SectionHeaderProps) {
  const classes = ["yk-section-header", className].filter(Boolean).join(" ");
  return (
    <div className={classes}>
      <h3 className="yk-section-title">{title}</h3>
      {subtitle ? <p className="yk-section-subtitle">{subtitle}</p> : null}
      {action ? <div className="yk-section-action">{action}</div> : null}
    </div>
  );
}

/* ─── R02.12 · Separator: separación visual sin ruido ─── */
export function Separator({ className = "" }: { className?: string }) {
  return <hr className={`yk-separator ${className}`} aria-hidden="true" />;
}

/* ─── R02.13 · Avatar: identidad visual de persona o entidad ─── */
export interface AvatarProps {
  src?: string;
  label: string;
  initials?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}
export function Avatar({ src, label, initials, size = "md", className = "" }: AvatarProps) {
  const classes = ["yk-avatar", `yk-avatar--${size}`, className].filter(Boolean).join(" ");
  const fallback = initials || label?.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2) || "?";
  return (
    <div className={classes} aria-label={label}>
      {src ? <img src={src} alt="" aria-hidden="true" /> : <span className="yk-avatar-initials">{fallback}</span>}
    </div>
  );
}

/* ─── R02.14 · Badge/Tag: identificación contextual ─── */
export interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "neutral";
  className?: string;
}
export function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  const classes = ["yk-badge", `yk-badge--${variant}`, className].filter(Boolean).join(" ");
  return <span className={classes}>{children}</span>;
}

/* ─── R02.15 · Amount: presentación consistente de importes ─── */
export interface AmountProps {
  value: number | null | undefined;
  currency?: string;
  className?: string;
}
export function Amount({ value, currency = "ARS", className = "" }: AmountProps) {
  const classes = ["yk-amount", className].filter(Boolean).join(" ");
  if (value === null || value === undefined) return <span className={classes}>—</span>;
  const formatted = new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(value / 100);
  return <span className={classes}>{formatted}</span>;
}

/* ─── R02.16 · Quantity: presentación de cantidades y unidades ─── */
export interface QuantityProps {
  value: number;
  unit?: string;
  className?: string;
}
export function Quantity({ value, unit, className = "" }: QuantityProps) {
  const classes = ["yk-quantity-display", className].filter(Boolean).join(" ");
  return <span className={classes}>{value} {unit ? <span className="yk-quantity-unit">{unit}</span> : null}</span>;
}

/* ─── R02.17 · Metric: indicador principal con contexto ─── */
export interface MetricProps {
  label: string;
  value: string | number;
  subtitle?: string;
  tone?: "neutral" | "positive" | "warning" | "danger";
  className?: string;
}
export function Metric({ label, value, subtitle, tone = "neutral", className = "" }: MetricProps) {
  const classes = ["yk-metric", `yk-metric--${tone}`, className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={label}>
      <span className="yk-metric-label">{label}</span>
      <span className="yk-metric-value">{value}</span>
      {subtitle ? <span className="yk-metric-subtitle">{subtitle}</span> : null}
    </div>
  );
}

/* ─── R02.18 · Summary: resumen de datos relacionados ─── */
export interface SummaryProps {
  items: Array<{ label: string; value: string | number }>;
  className?: string;
}
export function Summary({ items, className = "" }: SummaryProps) {
  const classes = ["yk-summary", className].filter(Boolean).join(" ");
  return (
    <dl className={classes}>
      {items.map((item, i) => (
        <div key={i} className="yk-summary-item">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ─── R02.19 · DetailGroup: organización de información secundaria ─── */
export interface DetailItem { label: string; value: ReactNode }
export interface DetailGroupProps {
  title?: string;
  items: DetailItem[];
  className?: string;
}
export function DetailGroup({ title, items, className = "" }: DetailGroupProps) {
  const classes = ["yk-detail-group", className].filter(Boolean).join(" ");
  return (
    <section className={classes}>
      {title ? <h4 className="yk-detail-title">{title}</h4> : null}
      <dl className="yk-detail-list">
        {items.map((item, i) => (
          <div key={i} className="yk-detail-item">
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ─── R02.20 · Timeline: secuencia temporal de eventos ─── */
export interface TimelineEvent { time: string; label: string; status?: "neutral" | "positive" | "warning" | "danger" }
export interface TimelineProps {
  events: TimelineEvent[];
  className?: string;
}
export function Timeline({ events, className = "" }: TimelineProps) {
  const classes = ["yk-timeline", className].filter(Boolean).join(" ");
  return (
    <ol className={classes} aria-label="Secuencia temporal">
      {events.map((event, i) => (
        <li key={i} className="yk-timeline-item">
          <time className="yk-timeline-time">{event.time}</time>
          <span className={`yk-timeline-label yk-timeline--${event.status ?? "neutral"}`}>{event.label}</span>
        </li>
      ))}
    </ol>
  );
}

/* ─── R02.21 · Media: imágenes y contenido visual con fallback ─── */
export interface MediaProps {
  src?: string;
  alt: string;
  fallback?: ReactNode;
  className?: string;
}
export function Media({ src, alt, fallback, className = "" }: MediaProps) {
  const classes = ["yk-media", className].filter(Boolean).join(" ");
  const [unavailable, setUnavailable] = useState<string>();
  return (
    <div className={classes}>
      {src && unavailable !== src
        ? <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setUnavailable(src)} />
        : fallback ?? <span className="yk-media-placeholder">{alt}</span>}
    </div>
  );
}

/* ─── R02.22 · BottomSheet: panel temporal desde abajo ─── */
export interface BottomSheetProps {
  open: boolean;
  labelId: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}
export function BottomSheet({ open, labelId, onClose, children, className = "" }: BottomSheetProps) {
  const classes = ["yk-bottom-sheet", className].filter(Boolean).join(" ");
  // Reutiliza ModalSurface: showModal, foco inicial/retorno, Escape, backdrop,
  // scroll lock compartido por documento. Evita duplicar responsabilidades.
  if (!open) return null;
  return (
    <ModalSurface labelId={labelId} className={classes} onDismiss={onDismissRef(onClose)}>
      {children}
    </ModalSurface>
  );
}

// ModalSurface exige onDismiss estable; se envuelve para no recrear la referencia.
function onDismissRef(onClose: () => void) {
  return () => onClose();
}

/* ─── R02.23 · Popover: información y opciones vinculadas a un elemento ─── */
export interface PopoverProps {
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  children: ReactNode;
  label?: string;
  className?: string;
}
export function Popover({ open, anchor, onClose, children, label = "Opciones", className = "" }: PopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function onKey(event: globalThis.KeyboardEvent) { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), [tabindex]")?.focus({ preventScroll: true });
  }, [open]);
  if (!open || !anchor) return null;
  const rect = anchor.getBoundingClientRect();
  const classes = ["yk-popover", className].filter(Boolean).join(" ");
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - 320));
  const top = rect.bottom + 8 + 240 > window.innerHeight ? Math.max(8, rect.top - 248) : rect.bottom + 8;
  return (
    <div className="yk-popover-wrapper">
      <div className="yk-popover-backdrop" onClick={onClose} />
      <div ref={panel} className={classes} role="dialog" aria-label={label} style={{ left: `${left}px`, top: `${top}px` }}>
        {children}
      </div>
    </div>
  );
}

/* ─── R02.24 · DatePicker: selección de fecha ─── */
export interface DatePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}
export function DatePicker({ label, value, onChange, disabled = false, className = "" }: DatePickerProps) {
  const id = useId();
  const classes = ["yk-date-picker", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="group" aria-label={label}>
      <label className="yk-date-label" htmlFor={id}>{label}</label>
      <input id={id} type="date" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="yk-date-input" />
    </div>
  );
}

/* ─── R02.25 · TimeSlot: presentación y selección de horario ─── */
export interface TimeSlotProps {
  time: string;
  label?: string;
  selected: boolean;
  available: boolean;
  onSelect: (time: string) => void;
  className?: string;
}
export function TimeSlot({ time, label, selected, available, onSelect, className = "" }: TimeSlotProps) {
  const classes = ["yk-time-slot", selected ? "yk-time-slot--selected" : "", !available ? "yk-time-slot--unavailable" : "", className].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      className={classes}
      disabled={!available}
      onClick={() => { if (available) onSelect(time); }}
    >
      <span className="yk-time-slot-time">{time}</span>
      {label ? <span className="yk-time-slot-label">{label}</span> : null}
    </button>
  );
}

/* ─── R02.26 · AgendaRow: presentación de eventos y turnos ─── */
export interface AgendaRowProps {
  time: string;
  customer: string;
  service: string;
  status: "CONFIRMED" | "NO_SHOW" | "CANCELLED" | "ATTENDED";
  onSelect?: () => void;
  className?: string;
}
const AGENDA_STATUS_LABEL: Record<AgendaRowProps["status"], { text: string; tone: "neutral" | "positive" | "warning" | "danger" }> = {
  CONFIRMED: { text: "Confirmada", tone: "positive" },
  NO_SHOW: { text: "No se presentó", tone: "warning" },
  CANCELLED: { text: "Cancelada", tone: "danger" },
  ATTENDED: { text: "Atendida", tone: "neutral" },
};
export function AgendaRow({ time, customer, service, status, onSelect, className = "" }: AgendaRowProps) {
  const classes = ["yk-agenda-row", `yk-agenda-row--${status.toLowerCase()}`, className].filter(Boolean).join(" ");
  const state = AGENDA_STATUS_LABEL[status];
  return (
    <button type="button" className={classes} onClick={onSelect}>
      <time className="yk-agenda-time">{time}</time>
      <div className="yk-agenda-copy"><strong>{customer}</strong><small>{service}</small></div>
      <StatusPill tone={state.tone} label={`Estado: ${state.text}`}>{state.text}</StatusPill>
    </button>
  );
}

/* ─── R02.27 · BookingTicket: resumen y revisión de una reserva ─── */
export interface BookingTicketProps {
  customer: string;
  service: string;
  professional: string;
  date: string;
  time: string;
  status: string;
  amount?: string;
  className?: string;
}
export function BookingTicket({ customer, service, professional, date, time, status, amount, className = "" }: BookingTicketProps) {
  const classes = ["yk-booking-ticket", className].filter(Boolean).join(" ");
  return (
    <section className={classes} role="region" aria-label="Reserva">
      <div className="yk-booking-header"><strong>{customer}</strong><span className="yk-booking-status">{status}</span></div>
      <div className="yk-booking-detail"><span>{service}</span><span>{professional}</span></div>
      <div className="yk-booking-datetime"><span>{date}</span><span>{time}</span></div>
      {amount ? <div className="yk-booking-amount">{amount}</div> : null}
    </section>
  );
}

/* ─── R02.28 · PaymentSummary: representación clara de un cobro ─── */
export interface PaymentSummaryProps {
  items: Array<{ label: string; amount: number }>;
  total: number;
  currency?: string;
  className?: string;
}
export function PaymentSummary({ items, total, currency = "ARS", className = "" }: PaymentSummaryProps) {
  const classes = ["yk-payment-summary", className].filter(Boolean).join(" ");
  const fmt = new Intl.NumberFormat("es-AR", { style: "currency", currency });
  return (
    <div className={classes}>
      {items.map((item, i) => (
        <div key={i} className="yk-payment-item"><span>{item.label}</span><span>{fmt.format(item.amount / 100)}</span></div>
      ))}
      <div className="yk-payment-total"><strong>Total</strong><strong>{fmt.format(total / 100)}</strong></div>
    </div>
  );
}

/* ─── R02.29 · PaymentMethodSelector: selección autorizada de medio de pago ─── */
export interface PaymentMethodOption { id: string; label: string; icon?: ReactNode }
export interface PaymentMethodSelectorProps {
  label: string;
  options: PaymentMethodOption[];
  value: string | null;
  onChange: (id: string) => void;
  disabled?: boolean;
  className?: string;
}
export function PaymentMethodSelector({ label, options, value, onChange, disabled = false, className = "" }: PaymentMethodSelectorProps) {
  const classes = ["yk-payment-selector", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="radiogroup" aria-label={label}>
      <label className="yk-payment-label">{label}</label>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`yk-payment-method ${option.id === value ? "yk-payment-method--selected" : ""} ${disabled ? "yk-payment-method--disabled" : ""}`}
          role="radio"
          aria-checked={option.id === value}
          disabled={disabled}
          onClick={() => { if (!disabled) onChange(option.id); }}
        >
          {option.icon}
          <span className="yk-payment-method-label">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ─── R02.30 · LoadingState: consulta en progreso ─── */
export function LoadingState({ label = "Cargando", className = "" }: { label?: string; className?: string }) {
  const classes = ["yk-loading", className].filter(Boolean).join(" ");
  return <div className={classes} role="status" aria-label={label}><span className="yk-loading-spinner" aria-hidden="true" /><span>{label}</span></div>;
}

/* ─── R02.31 · ErrorState: problema con recuperación ─── */
export interface ErrorStateProps { title: string; message?: string; onRetry?: () => void; className?: string }
export function ErrorState({ title, message, onRetry, className = "" }: ErrorStateProps) {
  const classes = ["yk-error", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="alert" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}{onRetry ? <button type="button" onClick={onRetry}>Reintentar</button> : null}
    </div>
  );
}

/* ─── R02.32 · SuccessState: resultado confirmado ─── */
export interface SuccessStateProps { title: string; message?: string; className?: string }
export function SuccessState({ title, message, className = "" }: SuccessStateProps) {
  const classes = ["yk-success", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}
    </div>
  );
}

/* ─── R02.33 · UnknownState: resultado incierto ─── */
export interface UnknownStateProps { title: string; message?: string; onCheck?: () => void; className?: string }
export function UnknownState({ title, message, onCheck, className = "" }: UnknownStateProps) {
  const classes = ["yk-unknown", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}{onCheck ? <button type="button" onClick={onCheck}>Verificar resultado</button> : null}
    </div>
  );
}

/* ─── R02.34 · PendingState: operación no confirmada ─── */
export interface PendingStateProps { title: string; message?: string; className?: string }
export function PendingState({ title, message, className = "" }: PendingStateProps) {
  const classes = ["yk-pending", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}
    </div>
  );
}

/* ─── R02.35 · DisabledState: indisponibilidad sin ambigüedad ─── */
export interface DisabledStateProps { title: string; message?: string; className?: string }
export function DisabledState({ title, message, className = "" }: DisabledStateProps) {
  const classes = ["yk-disabled", className].filter(Boolean).join(" ");
  return (
    <div className={classes} aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}
    </div>
  );
}

/* ─── R02.36 · StaleState: datos desactualizados ─── */
export interface StaleStateProps { title: string; message?: string; onRefresh?: () => void; className?: string }
export function StaleState({ title, message, onRefresh, className = "" }: StaleStateProps) {
  const classes = ["yk-stale", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}{onRefresh ? <button type="button" onClick={onRefresh}>Actualizar</button> : null}
    </div>
  );
}

/* ─── R02.37 · ValidationState: información que debe corregirse ─── */
export interface ValidationStateProps { title: string; message?: string; className?: string }
export function ValidationState({ title, message, className = "" }: ValidationStateProps) {
  const classes = ["yk-validation", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="alert" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}
    </div>
  );
}

/* ─── R02.38 · RecoveryState: consultar o recuperar operación anterior ─── */
export interface RecoveryStateProps { title: string; message?: string; onRecover?: () => void; className?: string }
export function RecoveryState({ title, message, onRecover, className = "" }: RecoveryStateProps) {
  const classes = ["yk-recovery", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="status" aria-label={title}>
      <h3>{title}</h3>{message ? <p>{message}</p> : null}{onRecover ? <button type="button" onClick={onRecover}>Recuperar</button> : null}
    </div>
  );
}

/* ─── R02.39 · WorkGallery: trabajos y contenido visual ─── */
export interface WorkItem { id: string; title: string; image?: string; summary?: string }
export interface WorkGalleryProps {
  works: WorkItem[];
  onSelect?: (id: string) => void;
  className?: string;
}
export function WorkGallery({ works, onSelect, className = "" }: WorkGalleryProps) {
  const classes = ["yk-work-gallery", className].filter(Boolean).join(" ");
  return (
    <div className={classes}>
      {works.map((work) => (
        <button
          key={work.id}
          type="button"
          className="yk-work-item"
          onClick={() => { if (onSelect) onSelect(work.id); }}
        >
          {work.image ? <img src={work.image} alt="" loading="lazy" /> : <span className="yk-work-placeholder" aria-hidden="true" />}
          <span className="yk-work-title">{work.title}</span>
          {work.summary ? <span className="yk-work-summary">{work.summary}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ─── R02.40 · AvailabilityPreview: opciones reales de reserva ─── */
export interface AvailabilitySlot { id: string; time: string; available: boolean }
export interface AvailabilityPreviewProps {
  date: string;
  slots: AvailabilitySlot[];
  onSelect: (time: string) => void;
  className?: string;
}
export function AvailabilityPreview({ date, slots, onSelect, className = "" }: AvailabilityPreviewProps) {
  const classes = ["yk-availability-preview", className].filter(Boolean).join(" ");
  return (
    <section className={classes} aria-label={`Disponibilidad ${date}`}>
      <h3>{date}</h3>
      <div className="yk-availability-grid">
        {slots.map((slot) => (
          <button
            key={slot.id}
            type="button"
            className={`yk-availability-slot ${slot.available ? "" : "yk-availability-slot--unavailable"}`}
            disabled={!slot.available}
            onClick={() => { if (slot.available) onSelect(slot.time); }}
          >
            {slot.time}
          </button>
        ))}
      </div>
    </section>
  );
}

/* ─── R02.41 · BookingStep: etapa de selección guiada ─── */
export interface BookingStepProps {
  step: number;
  total: number;
  label: string;
  completed: boolean;
  active: boolean;
  className?: string;
}
export function BookingStep({ step, total, label, completed, active, className = "" }: BookingStepProps) {
  const classes = ["yk-booking-step", completed ? "yk-booking-step--completed" : "", active ? "yk-booking-step--active" : "", className].filter(Boolean).join(" ");
  return (
    <div className={classes}>
      <span className="yk-booking-step-number">{completed ? "✓" : step}</span>
      {active && <><span className="yk-booking-step-label">{label}</span><span className="yk-booking-step-progress">{step} de {total}</span></>}
    </div>
  );
}

/* ─── R02.42 · BookingReview: revisión previa a confirmar ─── */
export interface BookingReviewItem { label: string; value: string }
export interface BookingReviewProps {
  items: BookingReviewItem[];
  onEdit?: (label: string) => void;
  className?: string;
}
export function BookingReview({ items, onEdit, className = "" }: BookingReviewProps) {
  const classes = ["yk-booking-review", className].filter(Boolean).join(" ");
  return (
    <section className={classes} aria-label="Revisión de reserva">
      <h3>Revisar reserva</h3>
      <ul className="yk-booking-review-list">
        {items.map((item, i) => (
          <li key={i} className="yk-booking-review-item">
            <span className="yk-booking-review-label">{item.label}</span>
            <span className="yk-booking-review-value">{item.value}</span>
            {onEdit ? <button type="button" className="yk-booking-review-edit" aria-label={`Editar ${item.label.toLocaleLowerCase("es-AR")}`} onClick={() => onEdit(item.label)}>Editar</button> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ─── R02.43 · CommercialSection: agrupaciones editoriales ─── */
export interface CommercialSectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}
export function CommercialSection({ title, subtitle, children, className = "" }: CommercialSectionProps) {
  const classes = ["yk-commercial-section", className].filter(Boolean).join(" ");
  return (
    <section className={classes}>
      <h2 className="yk-commercial-title">{title}</h2>
      {subtitle ? <p className="yk-commercial-subtitle">{subtitle}</p> : null}
      <div className="yk-commercial-content">{children}</div>
    </section>
  );
}

/* ─── R02.5 · FilterControl: aplicación, eliminación y persistencia de filtros ─── */
export interface FilterOption { value: string; label: string; disabled?: boolean }
export interface FilterControlProps {
  label: string;
  options: FilterOption[];
  value: string[];
  onChange: (values: string[]) => void;
  disabled?: boolean;
  className?: string;
}
export function FilterControl({ label, options, value, onChange, disabled = false, className = "" }: FilterControlProps) {
  const selected = new Set(value);
  const classes = ["yk-filter-control", className].filter(Boolean).join(" ");
  return (
    <div className={classes} role="group" aria-label={label}>
      {options.map((option) => {
        const isSelected = selected.has(option.value);
        return (
          <button
            key={option.value}
            type="button"
            className={`yk-filter-chip ${isSelected ? "yk-filter-chip--selected" : ""} ${option.disabled ? "yk-filter-chip--disabled" : ""}`}
            disabled={option.disabled || disabled}
            aria-pressed={isSelected}
            onClick={() => { if (!option.disabled && !disabled) onChange(isSelected ? value.filter((v) => v !== option.value) : [...value, option.value]); }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
