import { formatTime } from '@/shared/lib/format'
import type { Amenity } from '@/shared/lib/types'

/** Reglas de reserva en una frase, por ejemplo "De 09:00 a 22:00, hasta 30 días antes". */
export function describeRules(amenity: Amenity): string {
  const { horaApertura, horaCierre, anticipacionMaximaDias, maxReservasMesPorUnidad } = amenity
  const rules: string[] = []
  if (horaApertura && horaCierre) {
    rules.push(`de ${formatTime(horaApertura)} a ${formatTime(horaCierre)}`)
  } else if (horaApertura) {
    rules.push(`desde las ${formatTime(horaApertura)}`)
  } else if (horaCierre) {
    rules.push(`hasta las ${formatTime(horaCierre)}`)
  }
  if (anticipacionMaximaDias) rules.push(`hasta ${anticipacionMaximaDias} días antes`)
  if (maxReservasMesPorUnidad) rules.push(`${maxReservasMesPorUnidad} por mes y unidad`)
  if (amenity.bloqueaMorosos) rules.push('sin deuda vencida')

  const text = rules.join(', ')
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Sin restricciones'
}
