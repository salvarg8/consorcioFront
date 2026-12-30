import type { Rol } from './types'

export const roleLabels: Record<Rol, string> = {
  ADMIN: 'Administración',
  ENCARGADO: 'Encargado',
  PROPIETARIO: 'Propietario',
  INQUILINO: 'Inquilino',
}

export const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }))
