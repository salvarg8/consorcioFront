import ApartmentIcon from '@mui/icons-material/ApartmentOutlined'
import BuildIcon from '@mui/icons-material/HandymanOutlined'
import DoorIcon from '@mui/icons-material/MeetingRoomOutlined'
import EventIcon from '@mui/icons-material/EventOutlined'
import GavelIcon from '@mui/icons-material/GavelOutlined'
import HomeIcon from '@mui/icons-material/HomeOutlined'
import PaymentsIcon from '@mui/icons-material/PaymentsOutlined'
import PeopleIcon from '@mui/icons-material/PeopleOutlined'
import PoolIcon from '@mui/icons-material/PoolOutlined'
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined'
import ShoppingIcon from '@mui/icons-material/ShoppingBagOutlined'
import type { Rol } from '@/shared/lib/types'

const everyone: Rol[] = ['ADMIN', 'ENCARGADO', 'PROPIETARIO', 'INQUILINO']
const staff: Rol[] = ['ADMIN', 'ENCARGADO']
const neighbors: Rol[] = ['PROPIETARIO', 'INQUILINO']

export const navigation = [
  { to: '/', label: 'Inicio', Icon: HomeIcon, roles: everyone },
  { to: '/mis-expensas', label: 'Mis expensas', Icon: ReceiptIcon, roles: neighbors },
  { to: '/mis-reservas', label: 'Mis reservas', Icon: EventIcon, roles: neighbors },
  { to: '/mis-multas', label: 'Mis multas', Icon: GavelIcon, roles: neighbors },
  { to: '/liquidaciones', label: 'Liquidaciones', Icon: ReceiptIcon, roles: staff },
  { to: '/gastos', label: 'Gastos', Icon: ShoppingIcon, roles: staff },
  { to: '/pagos', label: 'Pagos', Icon: PaymentsIcon, roles: staff },
  { to: '/reservas', label: 'Reservas', Icon: EventIcon, roles: staff },
  { to: '/infracciones', label: 'Infracciones', Icon: GavelIcon, roles: staff },
  { to: '/unidades', label: 'Unidades', Icon: DoorIcon, roles: staff },
  { to: '/amenities', label: 'Amenities', Icon: PoolIcon, roles: everyone },
  { to: '/proveedores', label: 'Proveedores', Icon: BuildIcon, roles: staff },
  { to: '/usuarios', label: 'Usuarios', Icon: PeopleIcon, roles: staff },
  { to: '/consorcios', label: 'Consorcios', Icon: ApartmentIcon, roles: ['ADMIN'] as Rol[] },
]
