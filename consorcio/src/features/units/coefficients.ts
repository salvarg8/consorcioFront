import type { Unidad } from '@/shared/lib/types'

export const sumCoefficients = (units: Pick<Unidad, 'coeficiente'>[]) =>
  units.reduce((total, { coeficiente }) => total + coeficiente, 0)

/** Misma tolerancia que aplica el backend al generar una liquidación (más margen de redondeo). */
export const coefficientsMatch = (units: Pick<Unidad, 'coeficiente'>[]) =>
  Math.abs(sumCoefficients(units) - 1) <= 0.000001 + 1e-10
