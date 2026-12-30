import { useState } from 'react'
import { Alert, Box, Button } from '@mui/material'
import AttachIcon from '@mui/icons-material/AttachFile'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import { z } from 'zod'
import { useCurrentUser } from '@/app/store'
import { useLiquidaciones } from '@/features/liquidaciones/useLiquidaciones'
import { formatDate, formatMoney, formatPeriod, today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { pagadorLabels, rubroLabels, tipoGastoLabels, toOptions } from '@/shared/lib/labels'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Gasto } from '@/shared/lib/types'
import { optionalText, requiredNumber, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { Figure } from '@/shared/ui/Figure'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PeriodPicker } from '@/shared/ui/PeriodPicker'
import { RowIconButton } from '@/shared/ui/RowIconButton'
import { ReceiptDialog } from './ReceiptDialog'

const schema = z.object({
  descripcion: requiredText('Ingresá qué se pagó'),
  monto: requiredNumber('Ingresá el monto').pipe(z.number().positive('Tiene que ser mayor a 0')),
  fecha: requiredText('Elegí la fecha'),
  rubro: requiredText('Elegí el rubro'),
  proveedorId: optionalText.transform((value) => (value ? Number(value) : null)),
  tipo: z.string(),
  // Vacío: lo decide la API según el tipo.
  pagador: optionalText,
})

const sumOf = (expenses: Gasto[]) => expenses.reduce((sum, { monto }) => sum + monto, 0)

export function ExpensesPage() {
  const isAdmin = useCurrentUser().rol === 'ADMIN'
  const [period, setPeriod] = useState(() => today().slice(0, 7))
  const query = useResource('/expenses')
  const providers = useResource('/providers')
  const liquidaciones = useLiquidaciones()
  const [editing, setEditing] = useState<Gasto | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Gasto | null>(null)
  const [receiptOf, setReceiptOf] = useState<Gasto | null>(null)
  const current = editing === 'new' ? null : editing

  const published = liquidaciones.data?.some(
    ({ periodo, estado }) => periodo === period && estado === 'PUBLICADA',
  )
  const canEdit = isAdmin && published === false
  const expenses = query.data?.filter(({ periodo }) => periodo === period)
  const periodName = formatPeriod(period)

  const save = useAction({
    run: (form: z.infer<typeof schema>, consorcioId) => {
      const body = { ...form, periodo: period }
      return current
        ? request('PUT', `/expenses/${current.id}`, { consorcioId, body })
        : request('POST', '/expenses', { consorcioId, body })
    },
    success: current ? 'Gasto actualizado' : 'Gasto cargado',
    invalidate: ['/expenses'],
  })
  const remove = useAction({
    run: (id: number, consorcioId) => request('DELETE', `/expenses/${id}`, { consorcioId }),
    success: 'Gasto eliminado',
    invalidate: ['/expenses'],
  })

  // Un proveedor dado de baja sigue siendo el de sus gastos: hay que poder conservarlo al editar.
  const providerOptions = [
    { value: '', label: 'Sin proveedor' },
    ...(current?.proveedorId &&
    !providers.data?.some((provider) => provider.id === current.proveedorId)
      ? [{ value: current.proveedorId, label: `${current.proveedorNombre} (dado de baja)` }]
      : []),
    ...(providers.data ?? []).map(({ id, nombre }) => ({ value: id, label: nombre })),
  ]

  return (
    <>
      <PageHeader
        title="Gastos"
        description="Lo que pagó el consorcio en el mes. La liquidación reparte este total."
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
            <PeriodPicker period={period} onChange={setPeriod} />
            {canEdit && (
              <Button
                variant="contained"
                disabled={!providers.data}
                onClick={() => setEditing('new')}
              >
                Nuevo gasto
              </Button>
            )}
          </Box>
        }
      />
      {published && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {periodName} ya está publicado, así que sus gastos no se pueden cambiar. Si falta alguno,
          cargalo en el mes siguiente.
        </Alert>
      )}
      {expenses && expenses.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, mb: 3 }}>
          <Figure label="Total del mes" value={formatMoney(sumOf(expenses))} />
          {toOptions(tipoGastoLabels).map(({ value, label }) => {
            const total = sumOf(expenses.filter(({ tipo }) => tipo === value))
            return total > 0 && <Figure key={value} label={label} value={formatMoney(total)} />
          })}
        </Box>
      )}
      <DataTable
        key={period}
        label={`Gastos de ${periodName}`}
        query={{ data: expenses, error: query.error, refetch: query.refetch }}
        searchLabel="Buscar gasto o proveedor"
        searchText={(row) => `${row.descripcion} ${row.proveedorNombre ?? ''}`}
        filter={{
          label: 'Rubro',
          options: toOptions(rubroLabels),
          valueOf: (row) => row.rubro,
        }}
        columns={[
          {
            label: 'Gasto',
            render: (row) => row.descripcion,
            sortBy: (row) => row.descripcion,
          },
          { label: 'Fecha', render: (row) => formatDate(row.fecha), sortBy: (row) => row.fecha },
          {
            label: 'Rubro',
            render: (row) => rubroLabels[row.rubro],
            sortBy: (row) => rubroLabels[row.rubro],
          },
          {
            label: 'Proveedor',
            render: (row) => row.proveedorNombre ?? 'Sin proveedor',
            sortBy: (row) => row.proveedorNombre ?? '',
          },
          { label: 'Tipo', render: (row) => tipoGastoLabels[row.tipo] },
          { label: 'A cargo de', render: (row) => pagadorLabels[row.pagador] },
          {
            label: 'Monto',
            render: (row) => formatMoney(row.monto),
            sortBy: (row) => row.monto,
            numeric: true,
          },
        ]}
        actions={(row) => (
          <>
            {(isAdmin || row.comprobanteNombre) && (
              <RowIconButton
                label={row.comprobanteNombre ? 'Ver comprobante' : 'Adjuntar comprobante'}
                target={row.descripcion}
                onClick={() => setReceiptOf(row)}
              >
                <AttachIcon
                  fontSize="small"
                  color={row.comprobanteNombre ? 'primary' : 'disabled'}
                />
              </RowIconButton>
            )}
            {canEdit && (
              <>
                <RowIconButton
                  label="Editar"
                  target={row.descripcion}
                  onClick={() => setEditing(row)}
                >
                  <EditIcon fontSize="small" />
                </RowIconButton>
                <RowIconButton
                  label="Eliminar"
                  target={row.descripcion}
                  onClick={() => setDeleting(row)}
                >
                  <DeleteIcon fontSize="small" />
                </RowIconButton>
              </>
            )}
          </>
        )}
        empty={{
          title: `${periodName} no tiene gastos`,
          text: 'Cargá las facturas y sueldos del mes para poder liquidarlo.',
        }}
      />
      {editing && (
        <FormDialog
          title={current ? 'Editar gasto' : `Nuevo gasto de ${periodName.toLowerCase()}`}
          schema={schema}
          fields={[
            { name: 'descripcion', label: 'Qué se pagó' },
            { name: 'monto', label: 'Monto ($)', type: 'number', half: true },
            { name: 'fecha', label: 'Fecha', type: 'date', half: true },
            { name: 'rubro', label: 'Rubro', options: toOptions(rubroLabels), half: true },
            { name: 'proveedorId', label: 'Proveedor', options: providerOptions, half: true },
            {
              name: 'tipo',
              label: 'Tipo de expensa',
              options: toOptions(tipoGastoLabels),
              half: true,
            },
            {
              name: 'pagador',
              label: 'A cargo de',
              options: [{ value: '', label: 'Según el tipo' }, ...toOptions(pagadorLabels)],
              helper: 'Las ordinarias son del inquilino; el resto, del propietario',
              half: true,
            },
          ]}
          defaultValues={{
            descripcion: current?.descripcion ?? '',
            monto: String(current?.monto ?? ''),
            fecha: current?.fecha ?? today(),
            rubro: current?.rubro ?? '',
            proveedorId: String(current?.proveedorId ?? ''),
            tipo: current?.tipo ?? 'ORDINARIO',
            pagador: current?.pagador ?? '',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Cargar gasto'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="¿Eliminar el gasto?"
          confirmLabel="Eliminar gasto"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          {deleting.descripcion}, {formatMoney(deleting.monto)}. También se borra su comprobante.
        </ConfirmDialog>
      )}
      {receiptOf && (
        <ReceiptDialog expense={receiptOf} canEdit={isAdmin} onClose={() => setReceiptOf(null)} />
      )}
    </>
  )
}
