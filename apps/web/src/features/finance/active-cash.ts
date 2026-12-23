export function activeCashLabel(sessions: readonly unknown[] | null | undefined): string {
  if (sessions === null) return "Estado no disponible";
  if (!sessions) return "Consultando caja…";
  if (!sessions.length) return "Caja cerrada";
  return sessions.length === 1 ? "Sesión abierta" : sessions.length + " sesiones abiertas";
}
