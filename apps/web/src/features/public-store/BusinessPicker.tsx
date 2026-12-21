"use client";

import { useState } from "react";
import { Field } from "@youngkingz/ui";
import type { PublicBusiness } from "./api";

const normalized = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es-AR");

export function BusinessPicker({ businesses, label }: { businesses: PublicBusiness[]; label: string }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const search = normalized(query.trim());
  const nameCounts = new Map<string, number>();
  for (const { name } of businesses) {
    const key = normalized(name.trim());
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const options = businesses.map(({ id, name, location, tagline }) => {
    const duplicate = (nameCounts.get(normalized(name.trim())) ?? 0) > 1;
    const detail = duplicate ? location?.trim() || tagline?.trim() : "";
    return { id, name: detail ? `${name} · ${detail}` : name, location };
  });
  const filtered = options.filter(({ name, location }) => !search || normalized(`${name} ${location ?? ""}`).includes(search));
  const selectedVisible = filtered.some(({ id }) => id === selected);

  return <div className="store-picker">
    {businesses.length > 8 && <Field type="search" label="Buscar por nombre o ubicación" value={query}
      onChange={(event) => setQuery(event.target.value)} />}
    <label className="yk-field">
      <span>{label}</span>
      <select name="businessId" value={selectedVisible ? selected : ""} onChange={(event) => setSelected(event.target.value)} required>
        <option value="" disabled>Seleccioná una barbería</option>
        {filtered.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
    {!filtered.length && <span className="muted" role="status">Sin resultados para esa búsqueda.</span>}
  </div>;
}
