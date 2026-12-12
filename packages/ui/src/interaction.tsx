"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// Ownership por documento, no por orden de desmontaje. Dos diálogos anidados
// no pueden restaurar cada uno una copia distinta de body.style.overflow.
type ModalOwnership = { dialogs: HTMLDialogElement[]; overflow: string; trigger: Element | null };
const modalOwners = new WeakMap<Document, ModalOwnership>();

function usable(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && element.isConnected && !element.closest("[inert], [hidden]")
    && (element.checkVisibility?.() ?? element.getClientRects().length > 0) && !element.matches(":disabled");
}

function acquireModal(dialog: HTMLDialogElement, trigger: Element | null) {
  const document = dialog.ownerDocument;
  let ownership = modalOwners.get(document);
  if (!ownership) {
    ownership = { dialogs: [], overflow: document.body.style.overflow, trigger };
    modalOwners.set(document, ownership);
  }
  const state = ownership;
  state.dialogs.push(dialog);
  document.body.style.overflow = "hidden";
  return () => {
    state.dialogs = state.dialogs.filter((owner) => owner !== dialog);
    if (!state.dialogs.length) {
      document.body.style.overflow = state.overflow;
      modalOwners.delete(document);
    }
    // React puede desmontar padre/hijo en la misma operación. Esperar el fin
    // de ese commit evita devolver foco a un disparador que está desapareciendo.
    queueMicrotask(() => {
      const top = modalOwners.get(document)?.dialogs.at(-1);
      if (top) {
        if (usable(document.activeElement) && top.contains(document.activeElement)) return;
        const target = usable(trigger) && top.contains(trigger) ? trigger
          : top.querySelector<HTMLElement>("[tabindex], button:not(:disabled), input:not(:disabled), a[href]");
        if (usable(target)) target.focus({ preventScroll: true });
      } else if (usable(state.trigger)) {
        state.trigger.focus({ preventScroll: true });
      }
    });
  };
}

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
    const trigger = dialog.ownerDocument.activeElement;
    dialog.showModal();
    const release = acquireModal(dialog, trigger);
    if (openingFocus.current) dialog.querySelector<HTMLElement>(openingFocus.current)?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      release();
    };
  }, []);

  return <dialog ref={element} className={`yk-dialog ${className}`} aria-labelledby={labelId}
    onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    onKeyDown={(event) => {
      const dialog = event.currentTarget;
      if (event.key !== "Tab" || !(event.target instanceof Element) || event.target.closest("dialog") !== dialog) return;
      const stops = Array.from(dialog.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]"))
        .filter((candidate) => usable(candidate) && candidate.tabIndex >= 0 && candidate.closest("dialog") === dialog);
      const first = stops[0];
      const last = stops.at(-1);
      const active = dialog.ownerDocument.activeElement;
      if (event.shiftKey ? active === first || (active instanceof HTMLElement && active.tabIndex < 0) : active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }}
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
