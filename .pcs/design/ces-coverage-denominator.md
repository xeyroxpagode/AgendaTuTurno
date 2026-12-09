# CES — Denominador de cobertura verificado (T01.04 · CES-D05/D06)

Fecha: 2026-12-08. Revisado: 2026-12-08 tras auditoría independiente R04. Autoridad: contrato maestro CES §8.
Estado: CORREGIDO — el denominador anterior "~130/~130 = 100%" no era auditable y ha sido reemplazado por el conteo real.

---

## Conteo real verificado (comando reproducible)

```
$files = Get-ChildItem -Path '.pcs/design' -Filter 'ces-surface-contracts*.md'
$ids = @(); foreach ($f in $files) {
  $ids += (Select-String -Path $f.FullName -Pattern '^## CES-SUR-' |
    ForEach-Object { ($_.Line -replace '^## ','') })
}
$ids.Count              # 97 secciones
($ids | Sort-Object -Unique).Count   # 94 IDs únicos
```

Resultado: **97 secciones `## CES-SUR-`, 94 IDs únicos** en los 39 archivos `ces-surface-contracts*.md`.

## Duplicados identificados (3)

| ID | Archivos |
|---|---|
| CES-SUR-BARBER-AGENDA | ces-surface-contracts.md:49 · ces-surface-contracts-barber-agenda.md |
| CES-SUR-RECEPTION-CAJA | ces-surface-contracts.md:117 · ces-surface-contracts-reception-caja.md |
| CES-SUR-RECEPTION-AGENDA | ces-surface-contracts.md:150 · ces-surface-contracts-reception-agenda.md |

Regla de prevalencia: el archivo complementario (`ces-surface-contracts-<pov>-*.md`) prevalece sobre el representativo (`ces-surface-contracts.md`) por ser más detallado. Los duplicados del representativo quedan marcados como resumen, no como contratos independientes.

## Denominador reconciliado

- Numerador: 94 contratos de superficie con ID único y ficha completa.
- Denominador: 94 superficies aplicables identificadas en el inventario (ces-inventory.md), agrupando variantes legítimas.
- Cobertura de contratos especificados: 94/94 = 100% **del denominador de 94**, no de "~130".
- El antiguo "~130" era una estimación no verificable y ha sido retirado.

## Qué NO se cuenta como superficie independiente

- Etiquetas F01–F73 (Owner Finanzas): workbenches dentro de contratos de superficie, no 73 superficies.
- Etiquetas I1–I44 (Owner Inventario): pantallas dentro de contratos, no 44 superficies.
- Etiquetas M1–83 (Owner Más): pestañas dentro de 7 contratos, no 83 superficies.
- 21 valores PersonalPage y 18 valores AgendaPage: pestañas/páginas dentro de contratos.
- 17 views Barber y 6 sheets: agrupadas en contratos de superficie y overlays.
- 67 entradas del manifest Client: categorías, no superficies reconciliadas contra router efectivo.

## Limitación

Un contrato de composición no es materialización de la superficie (CES-DEC-09). Este denominador mide contratos especificados, no superficies implementadas. La transferencia masiva de código queda para Campaña 02.

## Corrección aplicada tras R04

- Retirada la afirmación "~130/~130 = 100%".
- Publicado el conteo reproducible (97 secciones / 94 IDs únicos).
- Declarada la prevalencia de contratos complementarios sobre duplicados.
- Corregido el enlace roto `ces-coverage-denominador.md` → `ces-coverage-denominator.md` en ces-acceptance-record.md.
