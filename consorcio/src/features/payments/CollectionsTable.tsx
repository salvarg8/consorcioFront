import { Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { formatDate, formatMoney } from '@/shared/lib/format'
import { medioPagoLabels } from '@/shared/lib/labels'
import { useResource } from '@/shared/lib/resources'
import { DataTable } from '@/shared/ui/DataTable'
import { StatusTag } from '@/shared/ui/StatusTag'

export function CollectionsTable() {
  const query = useResource('/collections')
  return (
    <DataTable
      label="Recibos"
      query={query}
      searchLabel="Buscar por unidad o número"
      searchText={(row) => `${row.numero} ${row.unidadFuncionalIdentificador}`}
      columns={[
        { label: 'Recibo', render: (row) => `N.º ${row.numero}`, sortBy: (row) => row.numero },
        {
          label: 'Unidad',
          render: (row) => row.unidadFuncionalIdentificador,
          sortBy: (row) => row.unidadFuncionalIdentificador,
        },
        { label: 'Fecha', render: (row) => formatDate(row.fecha), sortBy: (row) => row.fecha },
        { label: 'Medio', render: (row) => medioPagoLabels[row.medio] },
        {
          label: 'Estado',
          render: (row) => <StatusTag status={row.anulacion ? 'ANULADO' : 'VIGENTE'} />,
        },
        {
          label: 'Monto',
          render: (row) => formatMoney(row.monto),
          sortBy: (row) => row.monto,
          numeric: true,
        },
      ]}
      actions={(row) => (
        <Button component={Link} to={`/recibos/${row.id}`} aria-label={`Ver recibo ${row.numero}`}>
          Ver recibo
        </Button>
      )}
      empty={{
        title: 'Todavía no hay pagos registrados',
        text: 'Cuando una unidad pague, registralo y acá queda su recibo.',
      }}
    />
  )
}
