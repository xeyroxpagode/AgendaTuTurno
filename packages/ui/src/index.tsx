import { cloneElement, isValidElement, useId, type AriaAttributes, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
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
export interface SegmentedOption { value: string; label: string; icon?: ReactNode }

export interface SegmentedControlProps {
  options: SegmentedOption[];
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
}

export function SegmentedControl({ options, value, onValueChange, label }: SegmentedControlProps) {
  return (
    <div className="yk-segmented-control" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const pressed = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={`yk-segment ${pressed ? "yk-segment--pressed" : ""}`}
            role="radio"
            aria-checked={pressed}
            onClick={() => onValueChange(option.value)}
          >
            {option.icon}
            <span className="yk-segment-label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
