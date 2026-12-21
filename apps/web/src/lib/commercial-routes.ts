const aliases: Record<string, string> = {
  "/reserva": "/reservar", "/ingresar": "/cliente/ingresar", "/micuenta": "/cliente/cuenta",
  "/misreservas": "/cliente/mis-reservas", "/mispedidos": "/cliente/mis-cosas",
  "/staff": "/inicio-equipo", "/staff/equipo": "/team", "/staff/clientes": "/clients",
  "/staff/configuracion": "/account", "/staff/pedidos": "/inventario/pedidos",
};

export function internalPath(path: string) {
  return aliases[path] ?? (path.startsWith("/staff/") ? path.slice(6) : path);
}

export function commercialPath(path: string, staff = false) {
  return Object.keys(aliases).find(key => aliases[key] === path) ?? (staff ? "/staff" + path : path);
}
