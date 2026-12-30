import { useCurrentUser } from '@/app/store'
import { NeighborHome } from './NeighborHome'
import { StaffHome } from './StaffHome'

export function HomePage() {
  const { rol } = useCurrentUser()
  return rol === 'ADMIN' || rol === 'ENCARGADO' ? <StaffHome /> : <NeighborHome />
}
