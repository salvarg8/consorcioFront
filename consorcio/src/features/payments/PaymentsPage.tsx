import { useState } from 'react'
import { Box, Button, Tab, Tabs } from '@mui/material'
import AccountIcon from '@mui/icons-material/ReceiptLongOutlined'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { unitOptions } from '@/shared/lib/options'
import { ACCOUNT_KEYS, useAction, useResource } from '@/shared/lib/resources'
import type { Pago } from '@/shared/lib/types'
import { optionalText, requiredId, requiredNumber, requiredText } from '@/shared/lib/validation'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'
import { CollectionsTable } from './CollectionsTable'
import { debtColumns, debtFilter } from './debtColumns'
import { RegisterPaymentDialog } from './RegisterPaymentDialog'
import { owed } from './status'

const schema = z.object({
  unidadFuncionalId: requiredId('Elegí una unidad'),
  concepto: requiredText('Ingresá el concepto'),
  monto: requiredNumber('Ingresá el monto').pipe(z.number().nonnegative('No puede ser negativo')),
  fechaVencimiento: requiredText('Elegí el vencimiento'),
  descripcion: optionalText,
})

export function PaymentsPage() {
  const navigate = useNavigate()
  const query = useResource('/payments')
  const units = useResource('/units')
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState<Pago | 'any' | null>(null)
  const [tab, setTab] = useState<'debts' | 'receipts'>('debts')
  const now = today()

  const create = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      request('POST', '/payments', { consorcioId, body }),
    success: 'Deuda cargada',
    invalidate: ACCOUNT_KEYS,
  })

  const unitBalance = (unitId: number) =>
    (query.data ?? [])
      .filter(({ unidadFuncionalId }) => unidadFuncionalId === unitId)
      .reduce((sum, debt) => sum + owed(debt), 0)

  const debtsTable = (
    <DataTable
      label="Deudas"
      query={query}
      searchLabel="Buscar por unidad o concepto"
      searchText={(row) =>
        `${row.unidadFuncionalIdentificador} ${row.concepto} ${row.descripcion ?? ''}`
      }
      filter={debtFilter(now)}
      columns={debtColumns(now)}
      actions={(row) => (
        <>
          {row.estado !== 'PAGADO' && (
            <Button
              onClick={() => setPaying(row)}
              aria-label={`Registrar pago: ${row.concepto}, unidad ${row.unidadFuncionalIdentificador}`}
            >
              Registrar pago
            </Button>
          )}
          <RowIconButton
            label="Ver cuenta"
            target={`unidad ${row.unidadFuncionalIdentificador}, ${row.concepto}`}
            onClick={() => void navigate(`/unidades/${row.unidadFuncionalId}/cuenta`)}
          >
            <AccountIcon fontSize="small" />
          </RowIconButton>
        </>
      )}
      empty={{
        title: 'No hay deudas',
        text: 'Publicá una liquidación o cargá una deuda a mano.',
      }}
    />
  )

  return (
    <>
      <PageHeader
        title="Pagos"
        description="Lo que debe y lo que pagó cada unidad. Al publicar una liquidación, las expensas se cargan solas."
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button onClick={() => setCreating(true)}>Cargar deuda</Button>
            <Button variant="contained" onClick={() => setPaying('any')}>
              Registrar pago
            </Button>
          </Box>
        }
      />
      <Tabs
        value={tab}
        onChange={(_, value: typeof tab) => setTab(value)}
        aria-label="Pagos"
        sx={{ mb: 2 }}
      >
        <Tab value="debts" label="Deudas" id="tab-debts" aria-controls="panel-pagos" />
        <Tab value="receipts" label="Recibos" id="tab-receipts" aria-controls="panel-pagos" />
      </Tabs>
      <div role="tabpanel" id="panel-pagos" aria-labelledby={`tab-${tab}`}>
        {tab === 'receipts' ? <CollectionsTable /> : debtsTable}
      </div>
      {creating && (
        <FormDialog
          title="Cargar deuda"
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
          submitLabel="Cargar deuda"
          onSubmit={create.mutateAsync}
          onClose={() => setCreating(false)}
        />
      )}
      {paying && (
        <RegisterPaymentDialog
          {...(paying !== 'any' && {
            unit: {
              id: paying.unidadFuncionalId,
              identificador: paying.unidadFuncionalIdentificador,
            },
            balance: unitBalance(paying.unidadFuncionalId),
          })}
          onClose={() => setPaying(null)}
        />
      )}
    </>
  )
}
