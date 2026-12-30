import { formatDate, formatMoney, formatPeriod } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import { DataTable } from '@/shared/ui/DataTable'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'

export function MyInfractionsPage() {
  const query = useResource('/me/infractions')
  return (
    <>
      <PageHeader
        title="Mis multas"
        description="Las multas se cobran con las expensas del mes en que ocurrieron o, si ya se publicaron, con las siguientes."
      />
      <DataTable
        label="Mis multas"
        query={query}
        searchLabel="Buscar por motivo"
        searchText={(row) => `${row.motivo} ${row.descripcion ?? ''}`}
        columns={[
          { label: 'Motivo', render: (row) => row.motivo, sortBy: (row) => row.motivo },
          { label: 'Detalle', render: (row) => row.descripcion || 'Sin detalle' },
          { label: 'Unidad', render: (row) => row.unidadFuncionalIdentificador },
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
          },
        ]}
        empty={{ title: 'No tenés multas', text: 'Tu unidad no tiene infracciones registradas.' }}
      />
    </>
  )
}
