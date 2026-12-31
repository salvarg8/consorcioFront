import type { Unidad } from './types'

export const unitOptions = (units: Unidad[] = []) =>
  units
    .map((unit) => ({ value: unit.id, label: unit.identificador }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es', { numeric: true }))
