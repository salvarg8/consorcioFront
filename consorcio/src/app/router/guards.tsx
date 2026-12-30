import { Navigate, Outlet } from 'react-router-dom'
import type { Rol } from '@/shared/lib/types'
import { useAppSelector, useCurrentUser } from '../store'

export function RequireSession() {
  const token = useAppSelector((state) => state.session.token)
  return token ? <Outlet /> : <Navigate to="/login" replace />
}

export function RequireRole({ roles }: { roles: Rol[] }) {
  return roles.includes(useCurrentUser().rol) ? <Outlet /> : <Navigate to="/" replace />
}
