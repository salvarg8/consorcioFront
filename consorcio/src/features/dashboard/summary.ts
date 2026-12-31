import { paymentStatus } from '@/features/payments/status'
import type { Pago } from '@/shared/lib/types'

export interface UnitDebt {
  unitId: number
  unit: string
  amount: number
  payments: number
}

const sum = (payments: Pago[]) => payments.reduce((total, { monto }) => total + monto, 0)

export function summarizePayments(payments: Pago[], today: string) {
  const month = today.slice(0, 7)
  const dueThisMonth = payments.filter(({ fechaVencimiento }) => fechaVencimiento.startsWith(month))
  const overdue = payments.filter((payment) => paymentStatus(payment, today) === 'VENCIDO')

  const debts = new Map<number, UnitDebt>()
  for (const { unidadFuncionalId, unidadFuncionalIdentificador, monto } of overdue) {
    const debt = debts.get(unidadFuncionalId)
    debts.set(unidadFuncionalId, {
      unitId: unidadFuncionalId,
      unit: unidadFuncionalIdentificador,
      amount: (debt?.amount ?? 0) + monto,
      payments: (debt?.payments ?? 0) + 1,
    })
  }

  return {
    dueThisMonth: sum(dueThisMonth),
    collectedThisMonth: sum(dueThisMonth.filter(({ estado }) => estado === 'PAGADO')),
    pending: sum(payments.filter(({ estado }) => estado !== 'PAGADO')),
    overdue: sum(overdue),
    debts: [...debts.values()].sort((a, b) => b.amount - a.amount),
  }
}
