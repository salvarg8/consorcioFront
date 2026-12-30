import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNotify } from '@/shared/ui/notify'
import { useActiveConsorcio } from './activeConsorcio'
import { fetchAll } from './http'
import type {
  Amenity,
  Gasto,
  Infraccion,
  MiLiquidacion,
  Pago,
  Proveedor,
  Reserva,
  Unidad,
  Usuario,
} from './types'

interface Resources {
  '/units': Unidad
  '/users': Usuario
  '/amenities': Amenity
  '/reservations': Reserva
  '/infractions': Infraccion
  '/payments': Pago
  '/providers': Proveedor
  '/expenses': Gasto
  '/me/units': Unidad
  '/me/reservations': Reserva
  '/me/infractions': Infraccion
  '/me/payments': Pago
  '/me/liquidaciones': MiLiquidacion
}

export type ResourcePath = keyof Resources

/** Lista completa de un recurso del consorcio activo. */
export function useResource<P extends ResourcePath>(path: P) {
  const { id } = useActiveConsorcio()
  return useQuery({
    queryKey: [path, id],
    queryFn: ({ signal }) => fetchAll<Resources[P]>(path, id, signal),
  })
}

interface ActionOptions<V> {
  run: (variables: V, consorcioId: number) => Promise<unknown>
  success: string
  /** Primer elemento de las claves de consulta que quedan desactualizadas. */
  invalidate: string[]
}

/** Acción sobre el consorcio activo: avisa al terminar y refresca lo que cambió. */
export function useAction<V>({ run, success, invalidate }: ActionOptions<V>) {
  const { id } = useActiveConsorcio()
  const queryClient = useQueryClient()
  const notify = useNotify()
  return useMutation({
    mutationFn: (variables: V) => run(variables, id),
    onSuccess: async () => {
      notify(success)
      await Promise.all(invalidate.map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
    },
  })
}
