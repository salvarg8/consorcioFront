import type { EstadoPago, Pago } from '@/shared/lib/types'

/** Un pago puede llegar como PENDIENTE ya vencido: se resuelve con la fecha para que filtros y totales coincidan. */
export const paymentStatus = (
  payment: Pick<Pago, 'estado' | 'fechaVencimiento'>,
  today: string,
): EstadoPago =>
  payment.estado === 'PENDIENTE' && payment.fechaVencimiento < today ? 'VENCIDO' : payment.estado

/** Lo que falta pagar hoy: capital más interés por mora. */
export const owed = ({ saldo, interes }: Pick<Pago, 'saldo' | 'interes'>) => saldo + interes
