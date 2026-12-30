import { Box, Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { formatDate, formatMoney } from '@/shared/lib/format'
import type { Movimiento } from '@/shared/lib/types'
import { DataTable } from '@/shared/ui/DataTable'
import { ErrorState, Loading } from '@/shared/ui/Feedback'
import { Figure } from '@/shared/ui/Figure'
import { useAccount } from './useAccount'

const amount = (value: number | null) => (value === null ? '' : formatMoney(value))

/** Movimientos de una unidad, del más nuevo al más viejo, con el saldo después de cada uno. */
export function AccountStatement({ unitId }: { unitId: number }) {
  const query = useAccount(unitId)
  if (!query.data) {
    return query.error ? (
      <ErrorState error={query.error} onRetry={() => void query.refetch()} />
    ) : (
      <Loading />
    )
  }
  const { saldo, interes, movimientos, unidadFuncionalIdentificador } = query.data
  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, mb: 3 }}>
        <Figure
          label={saldo < 0 ? 'Saldo a favor' : 'Debe hoy'}
          value={formatMoney(Math.abs(saldo))}
        />
        {interes > 0 && <Figure label="Interés por mora" value={formatMoney(interes)} alert />}
      </Box>
      <DataTable<Movimiento>
        label={`Movimientos de la unidad ${unidadFuncionalIdentificador}`}
        query={{ data: movimientos.toReversed(), error: null, refetch: query.refetch }}
        searchLabel="Buscar movimiento"
        searchText={(row) => row.concepto}
        columns={[
          { label: 'Concepto', render: (row) => row.concepto },
          { label: 'Fecha', render: (row) => formatDate(row.fecha) },
          { label: 'Debe', render: (row) => amount(row.debe), numeric: true },
          { label: 'Haber', render: (row) => amount(row.haber), numeric: true },
          {
            label: 'Saldo',
            render: (row) =>
              row.saldo < 0 ? `${formatMoney(-row.saldo)} a favor` : formatMoney(row.saldo),
            numeric: true,
          },
        ]}
        actions={(row) =>
          row.cobroId !== null && (
            <Button
              component={Link}
              to={`/recibos/${row.cobroId}`}
              aria-label={`Ver ${row.concepto.toLowerCase()}`}
            >
              Ver recibo
            </Button>
          )
        }
        empty={{
          title: 'Sin movimientos',
          text: 'Las expensas y los pagos de la unidad van a aparecer acá.',
        }}
      />
    </>
  )
}
