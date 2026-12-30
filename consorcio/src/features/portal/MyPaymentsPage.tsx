import { Box, Typography } from '@mui/material'
import { expensaColumns } from '@/features/liquidaciones/expensaColumns'
import { paymentStatus } from '@/features/payments/status'
import { formatDate, formatMoney, formatPercent, formatPeriod, today } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import type { MiLiquidacion } from '@/shared/lib/types'
import { DataTable } from '@/shared/ui/DataTable'
import { Lines } from '@/shared/ui/Lines'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'

export function MyPaymentsPage() {
  const payments = useResource('/me/payments')
  const liquidaciones = useResource('/me/liquidaciones')
  const now = today()
  return (
    <>
      <PageHeader
        title="Mis expensas"
        description="Lo que debe y lo que ya pagó tu unidad. Los pagos los registra la administración."
      />
      <DataTable
        label="Mis pagos"
        query={payments}
        searchLabel="Buscar por concepto"
        searchText={(row) => `${row.concepto} ${row.unidadFuncionalIdentificador}`}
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
          { label: 'Unidad', render: (row) => row.unidadFuncionalIdentificador },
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
        empty={{
          title: 'No tenés pagos',
          text: 'Cuando se publiquen las expensas las vas a ver acá.',
        }}
      />
      <Box component="section" sx={{ mt: 5 }}>
        <Typography variant="h2" sx={{ mb: 2 }}>
          Cómo se calculó cada mes
        </Typography>
        <DataTable
          label="Mis liquidaciones"
          query={liquidaciones}
          searchLabel="Buscar período"
          searchText={(row) => `${formatPeriod(row.periodo)} ${row.unidadFuncionalIdentificador}`}
          columns={[
            {
              label: 'Período',
              render: (row) => formatPeriod(row.periodo),
              sortBy: (row) => row.periodo,
            },
            { label: 'Unidad', render: (row) => row.unidadFuncionalIdentificador },
            {
              label: 'Tu parte',
              render: (row) => (
                <>
                  {formatPercent(row.coeficienteAplicado)}
                  <Lines lines={[`de ${formatMoney(row.gastoComunMes)}`]} />
                </>
              ),
              numeric: true,
            },
            ...expensaColumns<MiLiquidacion>(),
            {
              label: 'Multas',
              render: (row) => formatMoney(row.totalInfraccionesMes),
              numeric: true,
            },
            {
              label: 'Reservas',
              render: (row) => formatMoney(row.totalAmenitiesMes),
              numeric: true,
            },
            {
              label: 'Total',
              render: (row) => <strong>{formatMoney(row.totalPagar)}</strong>,
              sortBy: (row) => row.totalPagar,
              numeric: true,
            },
          ]}
          empty={{
            title: 'Todavía no hay liquidaciones',
            text: 'La administración no publicó ninguna para tu unidad.',
          }}
        />
      </Box>
    </>
  )
}
