const moneyFormat = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const percentFormat = new Intl.NumberFormat('es-AR', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
})
const monthFormat = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })

export const formatMoney = (value: number) => moneyFormat.format(value)
export const formatPercent = (value: number) => percentFormat.format(value)

/** "2026-03-09" (o fecha y hora ISO) → "09/03/2026", sin pasar por zonas horarias. */
export const formatDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')
export const formatTime = (time: string) => time.slice(0, 5)

const pad = (value: number) => String(value).padStart(2, '0')

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const today = () => toIsoDate(new Date())

/** Suma meses a un período "YYYY-MM". */
export function shiftPeriod(period: string, months: number) {
  const [year = 0, month = 1] = period.split('-').map(Number)
  return toIsoDate(new Date(year, month - 1 + months, 1)).slice(0, 7)
}

export function formatPeriod(period: string) {
  const [year = 0, month = 1] = period.split('-').map(Number)
  const text = monthFormat.format(new Date(year, month - 1, 1))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const fullName = (person: { nombre: string; apellido: string }) =>
  `${person.nombre} ${person.apellido}`
