"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * MOT-VIEW-001: entrada del valor ya aceptado sobre un único nodo persistente.
 * Adapta AppShell.tsx:155–166; no retiene contenido ni modifica foco o scroll.
 * El consumidor conserva nodo/ref, renderiza `value` inmediatamente y entrega
 * un `order` sin duplicados, en el orden espacial de sus controles.
 *
 * Tokens heredados o locales, leídos en cada cambio: --duration-view (ms/s),
 * --ease-view (curva CSS), --view-distance (longitud CSS). La duración y curva
 * canónicas pertenecen al CSS, no a este hook. Sin tokens válidos o WAAPI se
 * conserva el resultado inmediato sin motion: no hay fallback temporal.
 * El nodo debe reservar transform/opacity para esta entrada (base: none/1).
 */
export function useViewTransition(
  ref: RefObject<HTMLElement | null>,
  value: string,
  order: readonly string[],
): void {
  const previousValue = useRef(value);
  const cancelMotion = useRef<(() => void) | null>(null);

  useLayoutEffect(() => () => {
    cancelMotion.current?.();
  }, []);

  useLayoutEffect(() => {
    const previous = previousValue.current;
    previousValue.current = value;
    // Una nueva identidad de order/ref o nuevos datos no reinician ni cortan
    // la entrada vigente si la selección aceptada sigue siendo la misma.
    if (previous === value) return;

    cancelMotion.current?.();
    const previousIndex = order.indexOf(previous);
    const nextIndex = order.indexOf(value);
    const element = ref.current;
    if (!element || previousIndex < 0 || nextIndex < 0) return;

    const view = element.ownerDocument.defaultView;
    if (!view || typeof element.animate !== "function" || typeof view.matchMedia !== "function") return;
    const preference = view.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    const style = view.getComputedStyle(element);
    const duration = durationInMilliseconds(style.getPropertyValue("--duration-view"));
    const easing = style.getPropertyValue("--ease-view").trim();
    const distance = style.getPropertyValue("--view-distance").trim();
    const offset = nextIndex > previousIndex ? distance : `calc(-1 * ${distance})`;
    const transform = `translateX(${offset})`;
    if (duration === null || duration <= 0 || !easing || !distance
      || !view.CSS.supports("animation-timing-function", easing)
      || !view.CSS.supports("transform", transform)) return;

    let motion: Animation;
    try {
      motion = element.animate(
        [{ transform, opacity: .72 }, { transform: "translateX(0)", opacity: 1 }],
        { duration, easing },
      );
    } catch {
      // WAAPI puede rechazar valores que CSS admite (p. ej. curvas en lista).
      // La decoración nunca debe impedir mostrar la selección aceptada.
      return;
    }

    function stop() {
      preference.removeEventListener("change", onPreferenceChange);
      motion.removeEventListener("finish", stop);
      motion.removeEventListener("cancel", stop);
      if (cancelMotion.current === stop) cancelMotion.current = null;
      // Sin fill/commitStyles: cancelar revela el contenido aceptado y su CSS.
      motion.cancel();
    }

    function onPreferenceChange() {
      if (preference.matches) stop();
    }

    cancelMotion.current = stop;
    preference.addEventListener("change", onPreferenceChange);
    motion.addEventListener("finish", stop);
    motion.addEventListener("cancel", stop);
  }, [ref, value, order]);
}

function durationInMilliseconds(raw: string): number | null {
  // Como HomePlus/motion.ts, admite la conversión ms → s del minificador.
  const match = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/i.exec(raw.trim());
  if (!match) return null;
  const duration = Number(match[1]) * (match[2].toLowerCase() === "s" ? 1000 : 1);
  return Number.isFinite(duration) ? duration : null;
}
