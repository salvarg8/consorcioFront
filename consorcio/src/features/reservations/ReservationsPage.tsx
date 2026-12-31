import { useState } from 'react'
import { Button } from '@mui/material'
import { formatDate, formatTime } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import type { Reserva } from '@/shared/lib/types'
import { DataTable } from '@/shared/ui/DataTable'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'
import { CancelReservationDialog } from './CancelReservationDialog'
import { ReservationDialog } from './ReservationDialog'
import { useConfirmReservation } from './useConfirmReservation'

export function ReservationsPage() {
  const query = useResource('/reservations')
  const units = useResource('/units')
  const [creating, setCreating] = useState(false)
  const [cancelling, setCancelling] = useState<Reserva | null>(null)

  const confirm = useConfirmReservation()

  const newButton = (
    <Button variant="contained" onClick={() => setCreating(true)}>
      Nueva reserva
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Reservas"
        description="Las reservas confirmadas se suman a la liquidación del mes en que se usan."
        actions={newButton}
      />
      <DataTable
        label="Reservas"
        query={query}
        searchLabel="Buscar por unidad o amenity"
        searchText={(row) =>
          `${row.amenityNombre} ${row.unidadFuncionalIdentificador} ${row.observaciones ?? ''}`
        }
        filter={{
          label: 'Estado',
          options: [
            { value: 'PENDIENTE', label: 'Pendiente' },
            { value: 'CONFIRMADA', label: 'Confirmada' },
            { value: 'CANCELADA', label: 'Cancelada' },
          ],
          valueOf: (row) => row.estado,
        }}
        columns={[
          {
            label: 'Amenity',
            render: (row) => row.amenityNombre,
            sortBy: (row) => row.amenityNombre,
          },
          {
            label: 'Unidad',
            render: (row) => row.unidadFuncionalIdentificador,
            sortBy: (row) => row.unidadFuncionalIdentificador,
          },
          {
            label: 'Fecha',
            render: (row) => formatDate(row.fecha),
            sortBy: (row) => row.fecha + row.horaInicio,
          },
          {
            label: 'Horario',
            render: (row) => `${formatTime(row.horaInicio)} a ${formatTime(row.horaFin)}`,
          },
          { label: 'Observaciones', render: (row) => row.observaciones || 'Ninguna' },
          { label: 'Estado', render: (row) => <StatusTag status={row.estado} /> },
        ]}
        actions={(row) => (
          <>
            {row.estado === 'PENDIENTE' && (
              <Button
                disabled={confirm.isPending}
                onClick={() => confirm.mutate(row.id)}
                aria-label={`Confirmar reserva de ${row.amenityNombre}, unidad ${row.unidadFuncionalIdentificador}`}
              >
                Confirmar
              </Button>
            )}
            {row.estado !== 'CANCELADA' && (
              <Button
                color="error"
                onClick={() => setCancelling(row)}
                aria-label={`Cancelar reserva de ${row.amenityNombre}, unidad ${row.unidadFuncionalIdentificador}`}
              >
                Cancelar
              </Button>
            )}
          </>
        )}
        empty={{
          title: 'No hay reservas',
          text: 'Cuando alguien reserve un espacio común lo vas a ver acá.',
        }}
      />
      {creating && <ReservationDialog units={units.data} onClose={() => setCreating(false)} />}
      {cancelling && (
        <CancelReservationDialog reservation={cancelling} onClose={() => setCancelling(null)} />
      )}
    </>
  )
}
