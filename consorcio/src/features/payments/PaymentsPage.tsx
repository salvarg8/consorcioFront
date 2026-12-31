import { useState } from 'react'
import { Button } from '@mui/material'
import { z } from 'zod'
import { formatDate, formatMoney, today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { unitOptions } from '@/shared/lib/options'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Pago } from '@/shared/lib/types'
import { optionalText, requiredId, requiredNumber, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'
import { paymentStatus } from './status'

const schema = z.object({
  unidadFuncionalId: requiredId('Elegí una unidad'),
  concepto: requiredText('Ingresá el concepto'),
  monto: requiredNumber('Ingresá el monto').pipe(z.number().nonnegative('No puede ser negativo')),
  fechaVencimiento: requiredText('Elegí el vencimiento'),
  descripcion: optionalText,
})

export function PaymentsPage() {
  const query = useResource('/payments')
  const units = useResource('/units')
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState<Pago | null>(null)
  const now = today()

  const create = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      request('POST', '/payments', { consorcioId, body }),
    success: 'Pago pendiente creado',
    invalidate: ['/payments'],
  })
  const pay = useAction({
    run: (id: number, consorcioId) => request('PATCH', `/payments/${id}/pay`, { consorcioId }),
    success: 'Pago registrado',
    invalidate: ['/payments', '/infractions'],
  })

  const newButton = (
    <Button variant="contained" onClick={() => setCreating(true)}>
      Nuevo pago pendiente
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Pagos"
        description="Lo que debe cada unidad. Al publicar una liquidación, las expensas se cargan solas."
        actions={newButton}
      />
      <DataTable
        label="Pagos"
        query={query}
        searchLabel="Buscar por unidad o concepto"
        searchText={(row) =>
          `${row.unidadFuncionalIdentificador} ${row.concepto} ${row.descripcion ?? ''}`
        }
        filter={{
          label: 'Estado',
          options: [
            { value: 'PENDIENTE', label: 'Pendiente' },
            { value: 'VENCIDO', label: 'Vencido' },
            { value: 'PAGADO', label: 'Pagado' },
          ],
          valueOf: (row) => paymentStatus(row, now),
        }}
        columns={[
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
          { label: 'Estado', render: (row) => <StatusTag status={paymentStatus(row, now)} /> },
          {
            label: 'Pagado el',
            render: (row) => (row.fechaPago ? formatDate(row.fechaPago) : 'Sin pagar'),
          },
        ]}
        actions={(row) =>
          row.estado !== 'PAGADO' && (
            <Button
              onClick={() => setPaying(row)}
              aria-label={`Registrar pago: ${row.concepto}, unidad ${row.unidadFuncionalIdentificador}`}
            >
              Registrar pago
            </Button>
          )
        }
        empty={{
          title: 'No hay pagos',
          text: 'Publicá una liquidación o cargá un pago pendiente a mano.',
        }}
      />
      {creating && (
        <FormDialog
          title="Nuevo pago pendiente"
          schema={schema}
          fields={[
            {
              name: 'unidadFuncionalId',
              label: 'Unidad',
              options: unitOptions(units.data),
              half: true,
              ...(units.data?.length === 0 && { helper: 'Primero cargá una unidad' }),
            },
            { name: 'fechaVencimiento', label: 'Vencimiento', type: 'date', half: true },
            { name: 'concepto', label: 'Concepto' },
            { name: 'monto', label: 'Monto ($)', type: 'number' },
            { name: 'descripcion', label: 'Descripción (opcional)', type: 'multiline' },
          ]}
          defaultValues={{
            unidadFuncionalId: '',
            fechaVencimiento: '',
            concepto: '',
            monto: '',
            descripcion: '',
          }}
          submitLabel="Crear pago pendiente"
          onSubmit={create.mutateAsync}
          onClose={() => setCreating(false)}
        />
      )}
      {paying && (
        <ConfirmDialog
          title="¿Registrar el pago?"
          confirmLabel="Registrar pago"
          onConfirm={() => pay.mutateAsync(paying.id)}
          onClose={() => setPaying(null)}
        >
          {paying.concepto}, unidad {paying.unidadFuncionalIdentificador}, por{' '}
          {formatMoney(paying.monto)}. Queda como pagado con fecha de hoy y no se puede deshacer.
        </ConfirmDialog>
      )}
    </>
  )
}
