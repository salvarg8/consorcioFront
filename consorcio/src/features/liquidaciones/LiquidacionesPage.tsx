import { useState } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatMoney, formatPercent, formatPeriod, shiftPeriod, today } from '@/shared/lib/format'
import { getStatus, request } from '@/shared/lib/http'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Liquidacion, LiquidacionUnidad } from '@/shared/lib/types'
import { requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { EmptyState, ErrorState, Loading } from '@/shared/ui/Feedback'
import { Figure } from '@/shared/ui/Figure'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PeriodPicker } from '@/shared/ui/PeriodPicker'
import { StatusTag } from '@/shared/ui/StatusTag'
import { expensaColumns } from './expensaColumns'
import { useLiquidaciones } from './useLiquidaciones'

const publishSchema = z.object({
  generarPagosPendientes: z.string().transform((value) => value === 'si'),
  fechaVencimiento: requiredText('Elegí el vencimiento'),
})

export function LiquidacionesPage() {
  const { id: consorcioId } = useActiveConsorcio()
  const [period, setPeriod] = useState(() => today().slice(0, 7))
  const [dialog, setDialog] = useState<'generate' | 'recalculate' | 'discard' | 'publish' | null>(
    null,
  )
  const closeDialog = () => setDialog(null)
  const periodName = formatPeriod(period)

  const query = useQuery({
    queryKey: ['liquidaciones', consorcioId, period],
    queryFn: async ({ signal }) => {
      try {
        return await request<Liquidacion>('GET', `/liquidaciones/${period}`, {
          params: { consorcioId },
          signal,
        })
      } catch (error) {
        if (getStatus(error) === 404) return null // Todavía no se generó.
        throw error
      }
    },
  })
  const { data: liquidacion } = query

  const history = useLiquidaciones()

  const expenses = useResource('/expenses')

  const generate = useAction({
    run: () =>
      request('POST', '/liquidaciones/generar', {
        params: { consorcioId },
        body: { periodo: period },
      }),
    success: 'Liquidación generada en borrador',
    invalidate: ['liquidaciones'],
  })
  const recalculate = useAction({
    run: (id: number) => request('PUT', `/liquidaciones/${id}`, { params: { consorcioId } }),
    success: 'Borrador recalculado',
    invalidate: ['liquidaciones'],
  })
  const discard = useAction({
    run: (id: number) => request('DELETE', `/liquidaciones/${id}`, { params: { consorcioId } }),
    success: 'Borrador anulado',
    invalidate: ['liquidaciones'],
  })
  const publish = useAction({
    run: ({ id, ...body }: z.infer<typeof publishSchema> & { id: number }) =>
      request('POST', `/liquidaciones/${id}/publicar`, {
        params: { consorcioId },
        body,
      }),
    success: 'Liquidación publicada',
    invalidate: ['liquidaciones', '/payments', '/infractions'],
  })

  const monthTotal = (expenses.data ?? [])
    .filter(({ periodo }) => periodo === period)
    .reduce((sum, { monto }) => sum + monto, 0)
  const total = liquidacion?.detalles.reduce((sum, unit) => sum + unit.totalPagar, 0) ?? 0

  return (
    <>
      <PageHeader
        title="Liquidaciones"
        description="Reparte los gastos del mes por coeficiente y suma multas y reservas."
        actions={<PeriodPicker period={period} onChange={setPeriod} />}
      />

      {liquidacion === undefined ? (
        query.error ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <Loading />
        )
      ) : liquidacion === null ? (
        <Paper variant="outlined">
          <EmptyState
            title={`${periodName} no tiene liquidación`}
            action={
              expenses.data &&
              (monthTotal > 0 ? (
                <Button variant="contained" onClick={() => setDialog('generate')}>
                  Generar liquidación
                </Button>
              ) : (
                <Button component={Link} to="/gastos" variant="contained">
                  Ir a gastos
                </Button>
              ))
            }
          >
            {monthTotal > 0
              ? `Hay ${formatMoney(monthTotal)} en gastos para repartir. Queda en borrador hasta que la publiques.`
              : 'Primero cargá los gastos del mes: la liquidación reparte ese total entre las unidades.'}
          </EmptyState>
        </Paper>
      ) : (
        <>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, mb: 3 }}>
            <Figure label="Gastos del mes" value={formatMoney(liquidacion.gastoComunMes)} />
            <Figure label="Total a cobrar" value={formatMoney(total)} />
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 2,
                ml: { md: 'auto' },
              }}
            >
              <StatusTag status={liquidacion.estado} />
              {liquidacion.estado === 'BORRADOR' && (
                <>
                  <Button onClick={() => setDialog('recalculate')}>Recalcular</Button>
                  <Button color="error" onClick={() => setDialog('discard')}>
                    Anular
                  </Button>
                  <Button variant="contained" onClick={() => setDialog('publish')}>
                    Publicar
                  </Button>
                </>
              )}
            </Box>
          </Box>
          <DataTable
            key={liquidacion.id}
            label={`Detalle de ${periodName}`}
            query={{ data: liquidacion.detalles, error: null, refetch: query.refetch }}
            searchLabel="Buscar unidad"
            searchText={(row) => row.unidadFuncionalIdentificador}
            columns={[
              {
                label: 'Unidad',
                render: (row) => row.unidadFuncionalIdentificador,
                sortBy: (row) => row.unidadFuncionalIdentificador,
              },
              {
                label: 'Coeficiente',
                render: (row) => formatPercent(row.coeficienteAplicado),
                sortBy: (row) => row.coeficienteAplicado,
                numeric: true,
              },
              ...expensaColumns<LiquidacionUnidad>(),
              {
                label: 'Multas',
                render: (row) => formatMoney(row.totalInfraccionesMes),
                sortBy: (row) => row.totalInfraccionesMes,
                numeric: true,
              },
              {
                label: 'Reservas',
                render: (row) => formatMoney(row.totalAmenitiesMes),
                sortBy: (row) => row.totalAmenitiesMes,
                numeric: true,
              },
              {
                label: 'Total a pagar',
                render: (row) => <strong>{formatMoney(row.totalPagar)}</strong>,
                sortBy: (row) => row.totalPagar,
                numeric: true,
              },
            ]}
            empty={{ title: 'Sin detalle', text: 'Esta liquidación no tiene unidades.' }}
          />
        </>
      )}

      {history.data && history.data.length > 0 && (
        <Box component="section" sx={{ mt: 5 }}>
          <Typography variant="h2" sx={{ mb: 2 }}>
            Todas las liquidaciones
          </Typography>
          <DataTable
            label="Todas las liquidaciones"
            query={history}
            searchLabel="Buscar período"
            searchText={(row) => `${formatPeriod(row.periodo)} ${row.periodo}`}
            columns={[
              {
                label: 'Período',
                render: (row) => formatPeriod(row.periodo),
                sortBy: (row) => row.periodo,
              },
              { label: 'Estado', render: (row) => <StatusTag status={row.estado} /> },
              {
                label: 'Gastos',
                render: (row) => formatMoney(row.gastoComunMes),
                sortBy: (row) => row.gastoComunMes,
                numeric: true,
              },
              {
                label: 'Total a cobrar',
                render: (row) => formatMoney(row.totalPagar),
                sortBy: (row) => row.totalPagar,
                numeric: true,
              },
            ]}
            actions={(row) =>
              row.periodo !== period && (
                <Button
                  aria-label={`Ver ${formatPeriod(row.periodo)}`}
                  onClick={() => {
                    setPeriod(row.periodo)
                    window.scrollTo({ top: 0 })
                  }}
                >
                  Ver
                </Button>
              )
            }
            empty={{ title: 'Sin liquidaciones', text: 'Todavía no generaste ninguna.' }}
          />
        </Box>
      )}

      {dialog === 'generate' && (
        <ConfirmDialog
          title={`¿Generar la liquidación de ${periodName.toLowerCase()}?`}
          confirmLabel="Generar borrador"
          onConfirm={() => generate.mutateAsync(undefined)}
          onClose={closeDialog}
        >
          Se reparten {formatMoney(monthTotal)} en gastos. Podés recalcularla o anularla hasta que
          la publiques.
        </ConfirmDialog>
      )}
      {dialog === 'recalculate' && liquidacion && (
        <ConfirmDialog
          title="¿Recalcular el borrador?"
          confirmLabel="Recalcular"
          onConfirm={() => recalculate.mutateAsync(liquidacion.id)}
          onClose={closeDialog}
        >
          Se vuelve a calcular todo con los gastos, unidades, multas y reservas que hay ahora.
        </ConfirmDialog>
      )}
      {dialog === 'discard' && liquidacion && (
        <ConfirmDialog
          title={`¿Anular el borrador de ${periodName.toLowerCase()}?`}
          confirmLabel="Anular borrador"
          destructive
          onConfirm={() => discard.mutateAsync(liquidacion.id)}
          onClose={closeDialog}
        >
          Se borra el cálculo y vas a poder generar el período de nuevo.
        </ConfirmDialog>
      )}
      {dialog === 'publish' && liquidacion && (
        <FormDialog
          title={`¿Publicar la liquidación de ${periodName.toLowerCase()}?`}
          description={`Son ${formatMoney(total)} entre ${liquidacion.detalles.length} unidades. No se puede deshacer.`}
          schema={publishSchema}
          fields={[
            {
              name: 'generarPagosPendientes',
              label: 'Pagos pendientes',
              options: [
                { value: 'si', label: 'Crear uno por unidad' },
                { value: 'no', label: 'No crearlos' },
              ],
              half: true,
            },
            { name: 'fechaVencimiento', label: 'Vencimiento', type: 'date', half: true },
          ]}
          defaultValues={{
            generarPagosPendientes: 'si',
            fechaVencimiento: `${shiftPeriod(period, 1)}-10`,
          }}
          submitLabel="Publicar liquidación"
          onSubmit={(form) => publish.mutateAsync({ ...form, id: liquidacion.id })}
          onClose={closeDialog}
        />
      )}
    </>
  )
}
