import { Box, Typography } from '@mui/material'
import { ExpensaPdfButton } from '@/features/liquidaciones/ExpensaPdfButton'
import { chargesColumn, expensaColumns, totalColumn } from '@/features/liquidaciones/expensaColumns'
import { AccountStatement } from '@/features/payments/AccountStatement'
import { debtColumns, debtFilter } from '@/features/payments/debtColumns'
import { formatMoney, formatPercent, formatPeriod, today } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import type { MiLiquidacion } from '@/shared/lib/types'
import { DataTable } from '@/shared/ui/DataTable'
import { Lines } from '@/shared/ui/Lines'
import { PageHeader } from '@/shared/ui/PageHeader'

export function MyPaymentsPage() {
  const payments = useResource('/me/payments')
  const units = useResource('/me/units')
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
        filter={debtFilter(now)}
        columns={debtColumns(now)}
        empty={{
          title: 'No tenés pagos',
          text: 'Cuando se publiquen las expensas las vas a ver acá.',
        }}
      />
      {units.data?.map((unit) => (
        <Box key={unit.id} component="section" sx={{ mt: 5 }}>
          <Typography variant="h2" sx={{ mb: 2 }}>
            Cuenta de la unidad {unit.identificador}
          </Typography>
          <AccountStatement unitId={unit.id} />
        </Box>
      ))}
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
            chargesColumn<MiLiquidacion>(),
            totalColumn<MiLiquidacion>('Total'),
          ]}
          actions={(row) => (
            <ExpensaPdfButton
              id={row.id}
              period={row.periodo}
              unit={row.unidadFuncionalIdentificador}
            />
          )}
          empty={{
            title: 'Todavía no hay liquidaciones',
            text: 'La administración no publicó ninguna para tu unidad.',
          }}
        />
      </Box>
    </>
  )
}
