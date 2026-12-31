import { formatDate } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { useAction } from '@/shared/lib/resources'
import type { Reserva } from '@/shared/lib/types'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'

interface CancelReservationDialogProps {
  reservation: Reserva
  onClose: () => void
}

export function CancelReservationDialog({ reservation, onClose }: CancelReservationDialogProps) {
  const cancel = useAction({
    run: (id: number, consorcioId) =>
      request('PATCH', `/reservations/${id}/cancel`, { consorcioId }),
    success: 'Reserva cancelada',
    invalidate: ['/reservations', '/me/reservations', 'availability'],
  })
  return (
    <ConfirmDialog
      title="¿Cancelar la reserva?"
      confirmLabel="Cancelar reserva"
      destructive
      onConfirm={() => cancel.mutateAsync(reservation.id)}
      onClose={onClose}
    >
      {reservation.amenityNombre}, unidad {reservation.unidadFuncionalIdentificador}, el{' '}
      {formatDate(reservation.fecha)}. El horario queda libre.
    </ConfirmDialog>
  )
}
