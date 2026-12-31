import { useQuery } from '@tanstack/react-query'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { request } from '@/shared/lib/http'
import type { LiquidacionResumen } from '@/shared/lib/types'

/** Todas las liquidaciones del consorcio activo, de la más nueva a la más vieja. */
export function useLiquidaciones() {
  const { id: consorcioId } = useActiveConsorcio()
  return useQuery({
    queryKey: ['liquidaciones', consorcioId],
    queryFn: ({ signal }) =>
      request<LiquidacionResumen[]>('GET', '/liquidaciones', { params: { consorcioId }, signal }),
  })
}
