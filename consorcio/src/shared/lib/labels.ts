import type { MedioPago, PagadorGasto, Rol, RubroGasto, TipoGasto } from './types'

export const roleLabels: Record<Rol, string> = {
  ADMIN: 'Administración',
  ENCARGADO: 'Encargado',
  PROPIETARIO: 'Propietario',
  INQUILINO: 'Inquilino',
}

export const rubroLabels: Record<RubroGasto, string> = {
  SUELDOS: 'Sueldos y cargas sociales',
  SERVICIOS_PUBLICOS: 'Servicios públicos',
  MANTENIMIENTO: 'Mantenimiento',
  REPARACIONES: 'Reparaciones',
  LIMPIEZA: 'Limpieza',
  SEGUROS: 'Seguros',
  IMPUESTOS: 'Impuestos y tasas',
  ADMINISTRACION: 'Administración',
  BANCARIOS: 'Gastos bancarios',
  OTROS: 'Otros',
}

export const tipoGastoLabels: Record<TipoGasto, string> = {
  ORDINARIO: 'Ordinaria',
  EXTRAORDINARIO: 'Extraordinaria',
  FONDO_RESERVA: 'Fondo de reserva',
}

export const pagadorLabels: Record<PagadorGasto, string> = {
  INQUILINO: 'Inquilino',
  PROPIETARIO: 'Propietario',
}

export const medioPagoLabels: Record<MedioPago, string> = {
  TRANSFERENCIA: 'Transferencia',
  EFECTIVO: 'Efectivo',
  DEPOSITO: 'Depósito',
  CHEQUE: 'Cheque',
  TARJETA: 'Tarjeta',
  OTRO: 'Otro',
}

export const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }))
