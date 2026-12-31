import { createContext, useContext } from 'react'
import type { Consorcio } from './types'

export const ActiveConsorcioContext = createContext<Consorcio | null>(null)

export function useActiveConsorcio(): Consorcio {
  const consorcio = useContext(ActiveConsorcioContext)
  if (!consorcio) throw new Error('useActiveConsorcio requiere un consorcio activo')
  return consorcio
}
