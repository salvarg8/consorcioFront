import { useState } from 'react'
import { Button } from '@mui/material'
import { CancelReservationDialog } from '@/features/reservations/CancelReservationDialog'
import { ReservationDialog } from '@/features/reservations/ReservationDialog'
import { formatDate, formatTime, today } from '@/shared/lib/format'
import { useResource } from '@/shared/lib/resources'
import type { Reserva } from '@/shared/lib/types'
import { DataTable } from '@/shared/ui/DataTable'
import { PageHeader } from '@/shared/ui/PageHeader'
import { StatusTag } from '@/shared/ui/StatusTag'

export function MyReservationsPage() {
  const query = useResource('/me/reservations')
  const units = useResource('/me/units')
  const [creating, setCreating] = useState(false)
  const [cancelling, setCancelling] = useState<Reserva | null>(null)
  const now = today()
  return (
    <>
      <PageHeader
        title="Mis reservas"
        description="La administración confirma cada reserva. El costo se suma a tus expensas del mes."
        actions={
          units.data &&
          units.data.length > 0 && (
            <Button variant="contained" onClick={() => setCreating(true)}>
              Nueva reserva
            </Button>
          )
        }
      />
      <DataTable
        label="Mis reservas"
        query={query}
        searchLabel="Buscar amenity"
        searchText={(row) => `${row.amenityNombre} ${row.observaciones ?? ''}`}
        columns={[
          {
            label: 'Amenity',
            render: (row) => row.amenityNombre,
            sortBy: (row) => row.amenityNombre,
          },
          { label: 'Unidad', render: (row) => row.unidadFuncionalIdentificador },
          {
            label: 'Fecha',
            render: (row) => formatDate(row.fecha),
            sortBy: (row) => row.fecha + row.horaInicio,
          },
          {
            label: 'Horario',
            render: (row) => `${formatTime(row.horaInicio)} a ${formatTime(row.horaFin)}`,
          },
          { label: 'Estado', render: (row) => <StatusTag status={row.estado} /> },
        ]}
        actions={(row) =>
          row.estado !== 'CANCELADA' &&
          row.fecha >= now && (
            <Button
              color="error"
              onClick={() => setCancelling(row)}
              aria-label={`Cancelar reserva de ${row.amenityNombre} del ${formatDate(row.fecha)}`}
            >
              Cancelar
            </Button>
          )
        }
        empty={{
          title: 'No tenés reservas',
          text:
            units.data?.length === 0
              ? 'Para reservar, la administración tiene que asignarte una unidad.'
              : 'Reservá un espacio común y seguí acá si te lo confirmaron.',
        }}
      />
      {creating && <ReservationDialog units={units.data} onClose={() => setCreating(false)} />}
      {cancelling && (
        <CancelReservationDialog reservation={cancelling} onClose={() => setCancelling(null)} />
      )}
    </>
  )
}
