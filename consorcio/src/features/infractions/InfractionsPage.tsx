import { useState } from 'react'
import { Button } from '@mui/material'
import { z } from 'zod'
import { formatDate, formatMoney, formatPeriod, today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { unitOptions } from '@/shared/lib/options'
import { useAction, useResource } from '@/shared/lib/resources'
import type { EstadoInfraccion, Infraccion } from '@/shared/lib/types'
import { optionalText, requiredId, requiredNumber, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'

const schema = z.object({
  unidadFuncionalId: requiredId('Elegí una unidad'),
  fecha: requiredText('Elegí la fecha').refine(
    (value) => value <= today(),
    'La fecha no puede ser futura',
  ),
  motivo: requiredText('Ingresá el motivo'),
  montoPenalizacion: requiredNumber('Ingresá el monto').pipe(
    z.number().nonnegative('No puede ser negativo'),
  ),
  descripcion: optionalText,
})

interface StatusChange {
  infraction: Infraccion
  estado: Exclude<EstadoInfraccion, 'PENDIENTE'>
}

export function InfractionsPage() {
  const query = useResource('/infractions')
  const units = useResource('/units')
  const [creating, setCreating] = useState(false)
  const [change, setChange] = useState<StatusChange | null>(null)

  const create = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      request('POST', '/infractions', { consorcioId, body }),
    success: 'Infracción registrada',
    invalidate: ['/infractions'],
  })
  const updateStatus = useAction({
    run: ({ infraction, estado }: StatusChange, consorcioId) =>
      request('PATCH', `/infractions/${infraction.id}/status`, { consorcioId, body: { estado } }),
    success: change?.estado === 'ANULADA' ? 'Infracción anulada' : 'Infracción marcada como pagada',
    invalidate: ['/infractions'],
  })

  const newButton = (
    <Button variant="contained" onClick={() => setCreating(true)}>
      Nueva infracción
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Infracciones"
        description="Las multas pendientes se suman a la liquidación del mes en que ocurrieron o, si ya se publicó, a la siguiente."
        actions={newButton}
      />
      <DataTable
        label="Infracciones"
        query={query}
        searchLabel="Buscar por unidad o motivo"
        searchText={(row) =>
          `${row.unidadFuncionalIdentificador} ${row.motivo} ${row.descripcion ?? ''}`
        }
        filter={{
          label: 'Estado',
          options: [
            { value: 'PENDIENTE', label: 'Pendiente' },
            { value: 'PAGADA', label: 'Pagada' },
            { value: 'ANULADA', label: 'Anulada' },
          ],
          valueOf: (row) => row.estado,
        }}
        columns={[
          { label: 'Motivo', render: (row) => row.motivo, sortBy: (row) => row.motivo },
          {
            label: 'Unidad',
            render: (row) => row.unidadFuncionalIdentificador,
            sortBy: (row) => row.unidadFuncionalIdentificador,
          },
          {
            label: 'Fecha',
            render: (row) => formatDate(row.fecha),
            sortBy: (row) => row.fecha,
          },
          {
            label: 'Multa',
            render: (row) => formatMoney(row.montoPenalizacion),
            sortBy: (row) => row.montoPenalizacion,
            numeric: true,
          },
          { label: 'Estado', render: (row) => <StatusTag status={row.estado} /> },
          {
            label: 'Liquidación',
            render: (row) =>
              row.periodoLiquidado ? formatPeriod(row.periodoLiquidado) : 'Sin liquidar',
            sortBy: (row) => row.periodoLiquidado ?? '',
          },
        ]}
        actions={(row) =>
          row.estado === 'PENDIENTE' &&
          !row.seSaldaConExpensas && (
            <>
              <Button
                onClick={() => setChange({ infraction: row, estado: 'PAGADA' })}
                aria-label={`Marcar pagada: ${row.motivo}, unidad ${row.unidadFuncionalIdentificador}`}
              >
                Marcar pagada
              </Button>
              <Button
                color="error"
                onClick={() => setChange({ infraction: row, estado: 'ANULADA' })}
                aria-label={`Anular: ${row.motivo}, unidad ${row.unidadFuncionalIdentificador}`}
              >
                Anular
              </Button>
            </>
          )
        }
        empty={{
          title: 'No hay infracciones',
          text: 'Registrá acá las faltas al reglamento y la multa que corresponde.',
        }}
      />
      {creating && (
        <FormDialog
          title="Nueva infracción"
          schema={schema}
          fields={[
            {
              name: 'unidadFuncionalId',
              label: 'Unidad',
              options: unitOptions(units.data),
              half: true,
              ...(units.data?.length === 0 && { helper: 'Primero cargá una unidad' }),
            },
            { name: 'fecha', label: 'Fecha', type: 'date', max: today(), half: true },
            { name: 'motivo', label: 'Motivo' },
            { name: 'montoPenalizacion', label: 'Multa ($)', type: 'number' },
            { name: 'descripcion', label: 'Descripción (opcional)', type: 'multiline' },
          ]}
          defaultValues={{
            unidadFuncionalId: '',
            fecha: today(),
            motivo: '',
            montoPenalizacion: '',
            descripcion: '',
          }}
          submitLabel="Registrar infracción"
          onSubmit={create.mutateAsync}
          onClose={() => setCreating(false)}
        />
      )}
      {change && (
        <ConfirmDialog
          title={
            change.estado === 'ANULADA' ? '¿Anular la infracción?' : '¿Marcar la multa como pagada?'
          }
          confirmLabel={change.estado === 'ANULADA' ? 'Anular infracción' : 'Marcar pagada'}
          destructive={change.estado === 'ANULADA'}
          onConfirm={() => updateStatus.mutateAsync(change)}
          onClose={() => setChange(null)}
        >
          {change.infraction.motivo}, unidad {change.infraction.unidadFuncionalIdentificador}, por{' '}
          {formatMoney(change.infraction.montoPenalizacion)}. No se va a sumar a las liquidaciones
          que generes después.
        </ConfirmDialog>
      )}
    </>
  )
}
