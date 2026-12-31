import { Alert, Box, Button, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { useCurrentUser } from '@/app/store'
import { owed, paymentStatus } from '@/features/payments/status'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatDate, formatMoney, formatTime, today } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import { ErrorState, Loading } from '@/shared/ui/Feedback'
import { Figure } from '@/shared/ui/Figure'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'
import { Section } from './Section'
import { summarizePayments } from './summary'

export function NeighborHome() {
  const { nombre } = useCurrentUser()
  const consorcio = useActiveConsorcio()
  const address = [consorcio.direccion, consorcio.ciudad].filter(Boolean).join(', ')
  return (
    <>
      <PageHeader title={`Hola, ${nombre}`} description={address || consorcio.nombre} />
      <Overview />
    </>
  )
}

function Overview() {
  const units = useResource('/me/units')
  const payments = useResource('/me/payments')
  const reservations = useResource('/me/reservations')
  const queries = [units, payments, reservations]
  const failed = queries.find((query) => query.error && !query.data)

  if (failed) {
    const retry = () => queries.forEach((query) => query.error && void query.refetch())
    return <ErrorState error={failed.error} onRetry={retry} />
  }
  if (!units.data || !payments.data || !reservations.data) return <Loading />
  if (units.data.length === 0) {
    return (
      <Alert severity="info" sx={{ maxWidth: '65ch' }}>
        Todavía no tenés una unidad asignada en este consorcio. Pedile a la administración que te la
        asigne para ver tus expensas y reservar.
      </Alert>
    )
  }

  const now = today()
  const { pending, overdue } = summarizePayments(payments.data, now)
  const unpaid = payments.data
    .filter(({ estado }) => estado !== 'PAGADO')
    .sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))
  const upcoming = reservations.data
    .filter(({ estado, fecha }) => estado !== 'CANCELADA' && fecha >= now)
    .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio))
  const unitNames = units.data.map(({ identificador }) => identificador).join(', ')

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Paper
        variant="outlined"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 3,
          p: { xs: 2.5, sm: 4 },
        }}
      >
        <Box>
          <Typography variant="h2">
            {units.data.length === 1 ? `Tu unidad: ${unitNames}` : `Tus unidades: ${unitNames}`}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, mt: 2 }}>
            <Figure label="Por pagar" value={formatMoney(pending)} />
            <Figure label="Ya vencido" value={formatMoney(overdue)} alert={overdue > 0} />
          </Box>
        </Box>
        <Button component={Link} to="/mis-reservas" variant="contained">
          Reservar un espacio
        </Button>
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
          title="Pagos pendientes"
          link={{ to: '/mis-expensas', label: 'Ver expensas' }}
          emptyText="Estás al día."
          rows={unpaid.map((payment) => ({
            id: payment.id,
            title: payment.concepto,
            detail:
              paymentStatus(payment, now) === 'VENCIDO'
                ? `Venció el ${formatDate(payment.fechaVencimiento)}`
                : `Vence el ${formatDate(payment.fechaVencimiento)}`,
            side: <strong>{formatMoney(owed(payment))}</strong>,
          }))}
        />
        <Section
          title="Próximas reservas"
          link={{ to: '/mis-reservas', label: 'Ver reservas' }}
          emptyText="No tenés reservas próximas."
          rows={upcoming.map((reservation) => ({
            id: reservation.id,
            title: reservation.amenityNombre,
            detail: `${formatDate(reservation.fecha)}, ${formatTime(reservation.horaInicio)} a ${formatTime(reservation.horaFin)}`,
            side: <StatusTag status={reservation.estado} />,
          }))}
        />
      </Box>
    </Box>
  )
}
