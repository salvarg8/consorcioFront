import { useState } from 'react'
import { Box, Button, IconButton, Paper, Typography } from '@mui/material'
import NextIcon from '@mui/icons-material/ChevronRight'
import PreviousIcon from '@mui/icons-material/ChevronLeft'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatMoney, formatPercent, formatPeriod, shiftPeriod, today } from '@/shared/lib/format'
import { getStatus, request } from '@/shared/lib/http'
import { useAction } from '@/shared/lib/resources'
import type { Liquidacion, LiquidacionResumen } from '@/shared/lib/types'
import { requiredNumber, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { EmptyState, ErrorState, Loading } from '@/shared/ui/Feedback'
import { Figure } from '@/shared/ui/Figure'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'

const schema = z.object({
  gastoComunMes: requiredNumber('Ingresá el gasto del mes').pipe(
    z.number().nonnegative('No puede ser negativo'),
  ),
})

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

  const history = useQuery({
    queryKey: ['liquidaciones', consorcioId],
    queryFn: ({ signal }) =>
      request<LiquidacionResumen[]>('GET', '/liquidaciones', { params: { consorcioId }, signal }),
  })

  const generate = useAction({
    run: (form: z.infer<typeof schema>) =>
      request('POST', '/liquidaciones/generar', {
        params: { consorcioId },
        body: { ...form, periodo: period },
      }),
    success: 'Liquidación generada en borrador',
    invalidate: ['liquidaciones'],
  })
  const recalculate = useAction({
    run: (form: z.infer<typeof schema>) =>
      request('PUT', `/liquidaciones/${liquidacion?.id}`, { params: { consorcioId }, body: form }),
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

  const total = liquidacion?.detalles.reduce((sum, unit) => sum + unit.totalPagar, 0) ?? 0

  return (
    <>
      <PageHeader
        title="Liquidaciones"
        description="Reparte el gasto común del mes por coeficiente y suma multas y reservas."
        actions={
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              aria-label="Mes anterior"
              onClick={() => setPeriod((value) => shiftPeriod(value, -1))}
            >
              <PreviousIcon />
            </IconButton>
            <Typography
              variant="h2"
              component="p"
              aria-live="polite"
              sx={{ minWidth: 176, textAlign: 'center' }}
            >
              {periodName}
            </Typography>
            <IconButton
              aria-label="Mes siguiente"
              onClick={() => setPeriod((value) => shiftPeriod(value, 1))}
            >
              <NextIcon />
            </IconButton>
          </Box>
        }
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
              <Button variant="contained" onClick={() => setDialog('generate')}>
                Generar liquidación
              </Button>
            }
          >
            Ingresá el gasto común del mes y se calcula cuánto paga cada unidad. Queda en borrador
            hasta que la publiques.
          </EmptyState>
        </Paper>
      ) : (
        <>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, mb: 3 }}>
            <Figure label="Gasto común" value={formatMoney(liquidacion.gastoComunMes)} />
            <Figure label="Total a cobrar" value={formatMoney(total)} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, ml: { md: 'auto' } }}>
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
              {
                label: 'Expensa',
                render: (row) => formatMoney(row.expensaBaseCalculada),
                sortBy: (row) => row.expensaBaseCalculada,
                numeric: true,
              },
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
                label: 'Gasto común',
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
        <FormDialog
          title={`Generar liquidación de ${periodName.toLowerCase()}`}
          description="Queda en borrador: podés recalcularla o anularla hasta que la publiques."
          schema={schema}
          fields={[{ name: 'gastoComunMes', label: 'Gasto común del mes ($)', type: 'number' }]}
          defaultValues={{ gastoComunMes: '' }}
          submitLabel="Generar borrador"
          onSubmit={generate.mutateAsync}
          onClose={closeDialog}
        />
      )}
      {dialog === 'recalculate' && liquidacion && (
        <FormDialog
          title="Recalcular el borrador"
          description="Vuelve a calcular todo con las unidades, multas y reservas que hay ahora."
          schema={schema}
          fields={[{ name: 'gastoComunMes', label: 'Gasto común del mes ($)', type: 'number' }]}
          defaultValues={{ gastoComunMes: String(liquidacion.gastoComunMes) }}
          submitLabel="Recalcular"
          onSubmit={recalculate.mutateAsync}
          onClose={closeDialog}
        />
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
