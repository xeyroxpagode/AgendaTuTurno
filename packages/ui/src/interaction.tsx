"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export function QuantityStepper({ label, value, max = 99, disabled, onChange }: {
  label: string;
  value: number;
  max?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return <div className="yk-quantity" role="group" aria-label={label}>
    <button type="button" aria-label={`Quitar una unidad de ${label}`} disabled={disabled || value <= 0} onClick={() => onChange(value - 1)}>−</button>
    <output aria-live="polite">{value}</output>
    <button type="button" aria-label={`Agregar una unidad de ${label}`} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>+</button>
  </div>;
}

export function ModalSurface({ labelId, initialFocus, className = "", onDismiss, children }: {
  labelId: string;
  initialFocus?: string;
  className?: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const openingFocus = useRef(initialFocus);
  const backdropPressed = useRef(false);
  useLayoutEffect(() => {
    const dialog = element.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    if (openingFocus.current) dialog.querySelector<HTMLElement>(openingFocus.current)?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={element} className={`yk-dialog ${className}`} aria-labelledby={labelId}
    onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    onPointerDown={(event) => {
      backdropPressed.current = event.currentTarget === event.target && outside(event.currentTarget, event.clientX, event.clientY);
    }}
    onClick={(event) => {
      const dismiss = backdropPressed.current && event.currentTarget === event.target && outside(event.currentTarget, event.clientX, event.clientY);
      backdropPressed.current = false;
      if (dismiss) onDismiss();
    }}>{children}</dialog>;
}

function outside(dialog: HTMLDialogElement, x: number, y: number) {
  const bounds = dialog.getBoundingClientRect();
  return x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom;
}
