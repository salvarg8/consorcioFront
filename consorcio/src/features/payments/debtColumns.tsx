import { formatDate, formatMoney } from '@/shared/lib/format'
import type { Pago } from '@/shared/lib/types'
import type { Column } from '@/shared/ui/DataTable'
import { Lines } from '@/shared/ui/Lines'
import { StatusTag } from '@/shared/ui/StatusTag'
import { owed, paymentStatus } from './status'

export const debtFilter = (today: string) => ({
  label: 'Estado',
  options: [
    { value: 'PENDIENTE', label: 'Pendiente' },
    { value: 'VENCIDO', label: 'Vencido' },
    { value: 'PAGADO', label: 'Pagado' },
  ],
  valueOf: (row: Pago) => paymentStatus(row, today),
})

export const debtColumns = (today: string): Column<Pago>[] => [
  { label: 'Concepto', render: (row) => row.concepto, sortBy: (row) => row.concepto },
  {
    label: 'Unidad',
    render: (row) => row.unidadFuncionalIdentificador,
    sortBy: (row) => row.unidadFuncionalIdentificador,
  },
  {
    label: 'Vencimiento',
    render: (row) => formatDate(row.fechaVencimiento),
    sortBy: (row) => row.fechaVencimiento,
  },
  {
    label: 'Monto',
    render: (row) => formatMoney(row.monto),
    sortBy: (row) => row.monto,
    numeric: true,
  },
  {
    label: 'Falta pagar',
    render: (row) => (
      <>
        {formatMoney(owed(row))}
        {row.interes > 0 && <Lines lines={[`Incluye ${formatMoney(row.interes)} de interés`]} />}
      </>
    ),
    sortBy: owed,
    numeric: true,
  },
  {
    label: 'Estado',
    render: (row) => (
      <>
        <StatusTag status={paymentStatus(row, today)} />
        {row.fechaPago && <Lines lines={[formatDate(row.fechaPago)]} />}
      </>
    ),
  },
]
