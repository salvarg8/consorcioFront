import { getErrorMessage, request } from '@/shared/lib/http'
import { useAction } from '@/shared/lib/resources'
import { useNotify } from '@/shared/ui/notify'

/** Se confirma con un clic, sin diálogo: el error se muestra como aviso. */
export function useConfirmReservation() {
  const notify = useNotify()
  const action = useAction({
    run: (id: number, consorcioId) =>
      request('PATCH', `/reservations/${id}/confirm`, { consorcioId }),
    success: 'Reserva confirmada',
    invalidate: ['/reservations'],
  })
  return {
    isPending: action.isPending,
    mutate: (id: number) =>
      action.mutate(id, { onError: (error) => notify(getErrorMessage(error), 'error') }),
  }
}
