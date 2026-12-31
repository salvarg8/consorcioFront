import { owed, paymentStatus } from '@/features/payments/status'
import type { Pago } from '@/shared/lib/types'

export interface UnitDebt {
  unitId: number
  unit: string
  amount: number
  payments: number
}

const sum = (payments: Pago[], amount: (payment: Pago) => number) =>
  payments.reduce((total, payment) => total + amount(payment), 0)

export function summarizePayments(payments: Pago[], today: string) {
  const month = today.slice(0, 7)
  const dueThisMonth = payments.filter(({ fechaVencimiento }) => fechaVencimiento.startsWith(month))
  const overdue = payments.filter((payment) => paymentStatus(payment, today) === 'VENCIDO')

  const debts = new Map<number, UnitDebt>()
  for (const payment of overdue) {
    const { unidadFuncionalId, unidadFuncionalIdentificador } = payment
    const debt = debts.get(unidadFuncionalId)
    debts.set(unidadFuncionalId, {
      unitId: unidadFuncionalId,
      unit: unidadFuncionalIdentificador,
      amount: (debt?.amount ?? 0) + owed(payment),
      payments: (debt?.payments ?? 0) + 1,
    })
  }

  return {
    dueThisMonth: sum(dueThisMonth, ({ monto }) => monto),
    collectedThisMonth: sum(dueThisMonth, ({ monto, saldo }) => monto - saldo),
    pending: sum(payments, owed),
    overdue: sum(overdue, owed),
    debts: [...debts.values()].sort((a, b) => b.amount - a.amount),
  }
}
