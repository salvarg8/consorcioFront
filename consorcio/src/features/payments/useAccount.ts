import { useQuery } from '@tanstack/react-query'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { request } from '@/shared/lib/http'
import type { EstadoCuenta } from '@/shared/lib/types'

/** Cuenta corriente de una unidad del consorcio activo. */
export function useAccount(unitId: number) {
  const { id: consorcioId } = useActiveConsorcio()
  return useQuery({
    queryKey: ['/account', consorcioId, unitId],
    queryFn: ({ signal }) =>
      request<EstadoCuenta>('GET', `/units/${unitId}/account`, { consorcioId, signal }),
  })
}
