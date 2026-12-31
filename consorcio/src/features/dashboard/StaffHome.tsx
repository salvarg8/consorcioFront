import type { ReactNode } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import { useConfirmReservation } from '@/features/reservations/useConfirmReservation'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatDate, formatMoney, formatPeriod, formatTime, today } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import { ErrorState, Loading } from '@/shared/ui/Feedback'
import { Figure } from '@/shared/ui/Figure'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Section } from './Section'
import { CollectionRing } from './CollectionRing'
import { summarizePayments } from './summary'

export function StaffHome() {
  const consorcio = useActiveConsorcio()
  const payments = useResource('/payments')
  const reservations = useResource('/reservations')
  const infractions = useResource('/infractions')
  const confirm = useConfirmReservation()

  const queries = [payments, reservations, infractions]
  const failed = queries.find((query) => query.error && !query.data)
  const retry = () => queries.forEach((query) => query.error && void query.refetch())
  const now = today()

  let content: ReactNode
  if (failed) {
    content = <ErrorState error={failed.error} onRetry={retry} />
  } else if (!payments.data || !reservations.data || !infractions.data) {
    content = <Loading />
  } else {
    const summary = summarizePayments(payments.data, now)
    const toConfirm = reservations.data
      .filter(({ estado, fecha }) => estado === 'PENDIENTE' && fecha >= now)
      .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio))
    const openFines = infractions.data.filter(({ estado }) => estado === 'PENDIENTE')

    content = (
      <Box sx={{ display: 'grid', gap: 3 }}>
        <Paper
          variant="outlined"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: { xs: 3, md: 6 },
            p: { xs: 2.5, sm: 4 },
          }}
        >
          {summary.dueThisMonth > 0 && (
            <CollectionRing ratio={summary.collectedThisMonth / summary.dueThisMonth} />
          )}
          <Box sx={{ flex: '1 1 280px' }}>
            <Typography variant="h2">Vencimientos de {formatPeriod(now).toLowerCase()}</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {summary.dueThisMonth > 0
                ? `Se cobraron ${formatMoney(summary.collectedThisMonth)} de ${formatMoney(summary.dueThisMonth)}.`
                : 'Ningún pago vence este mes.'}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, mt: 3 }}>
              <Figure label="Por cobrar en total" value={formatMoney(summary.pending)} />
              <Figure
                label="Ya vencido"
                value={formatMoney(summary.overdue)}
                alert={summary.overdue > 0}
              />
              <Figure
                label="Multas pendientes"
                value={formatMoney(
                  openFines.reduce((total, fine) => total + fine.montoPenalizacion, 0),
                )}
              />
            </Box>
          </Box>
        </Paper>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { md: '1fr 1fr' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Section
            title="Unidades con deuda vencida"
            link={{ to: '/pagos', label: 'Ver pagos' }}
            emptyText="Ninguna unidad tiene deuda vencida."
            rows={summary.debts.map((debt) => ({
              id: debt.unitId,
              title: `Unidad ${debt.unit}`,
              detail: debt.payments === 1 ? '1 pago vencido' : `${debt.payments} pagos vencidos`,
              side: <strong>{formatMoney(debt.amount)}</strong>,
            }))}
          />
          <Section
            title="Reservas por confirmar"
            link={{ to: '/reservas', label: 'Ver reservas' }}
            emptyText="No hay reservas esperando confirmación."
            rows={toConfirm.map((reservation) => ({
              id: reservation.id,
              title: `${reservation.amenityNombre}, unidad ${reservation.unidadFuncionalIdentificador}`,
              detail: `${formatDate(reservation.fecha)}, ${formatTime(reservation.horaInicio)} a ${formatTime(reservation.horaFin)}`,
              side: (
                <Button
                  disabled={confirm.isPending}
                  onClick={() => confirm.mutate(reservation.id)}
                  aria-label={`Confirmar ${reservation.amenityNombre}, unidad ${reservation.unidadFuncionalIdentificador}`}
                >
                  Confirmar
                </Button>
              ),
            }))}
          />
        </Box>
      </Box>
    )
  }

  return (
    <>
      <PageHeader
        title={consorcio.nombre}
        description={[consorcio.direccion, consorcio.ciudad].filter(Boolean).join(', ')}
      />
      {content}
    </>
  )
}
