// Tipos de la API (DTOs del backend).
export type Rol = 'ADMIN' | 'ENCARGADO' | 'PROPIETARIO' | 'INQUILINO'
export type EstadoPago = 'PENDIENTE' | 'PAGADO' | 'VENCIDO'
export type EstadoReserva = 'PENDIENTE' | 'CONFIRMADA' | 'CANCELADA'
export type EstadoInfraccion = 'PENDIENTE' | 'PAGADA' | 'ANULADA'
export type EstadoLiquidacion = 'BORRADOR' | 'PUBLICADA'

export interface Usuario {
  id: number
  nombre: string
  apellido: string
  email: string
  rol: Rol
  activo: boolean
  consorcioIds: number[]
}

export interface Consorcio {
  id: number
  nombre: string
  direccion: string | null
  ciudad: string | null
  cuit: string | null
  activo: boolean
  administracionId: number
}

export interface Unidad {
  id: number
  identificador: string
  piso: number
  descripcion: string | null
  coeficiente: number
  activa: boolean
  consorcioId: number
  propietario: Usuario | null
  inquilino: Usuario | null
}

export interface Amenity {
  id: number
  nombre: string
  descripcion: string | null
  capacidadMaxima: number
  costo: number
  habilitado: boolean
  consorcioId: number
  horaApertura: string | null
  horaCierre: string | null
  anticipacionMaximaDias: number | null
  maxReservasMesPorUnidad: number | null
  bloqueaMorosos: boolean
}

export interface Reserva {
  id: number
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  amenityId: number
  amenityNombre: string
  fecha: string
  horaInicio: string
  horaFin: string
  estado: EstadoReserva
  observaciones: string | null
  usuarioCreadorEmail: string
}

export interface Infraccion {
  id: number
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  fecha: string
  motivo: string
  descripcion: string | null
  montoPenalizacion: number
  estado: EstadoInfraccion
  /** Liquidación que la cobra, por ejemplo "2026-03". */
  periodoLiquidado: string | null
  /** false: se publicó sin generar pagos, así que se salda a mano. */
  seSaldaConExpensas: boolean
}

export interface Pago {
  id: number
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  concepto: string
  descripcion: string | null
  monto: number
  fechaVencimiento: string
  estado: EstadoPago
  fechaPago: string | null
}

export interface LiquidacionUnidad {
  id: number
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  coeficienteAplicado: number
  expensaBaseCalculada: number
  totalInfraccionesMes: number
  totalAmenitiesMes: number
  totalPagar: number
}

export interface Liquidacion {
  id: number
  consorcioId: number
  periodo: string
  gastoComunMes: number
  estado: EstadoLiquidacion
  detalles: LiquidacionUnidad[]
}

export interface LiquidacionResumen {
  id: number
  periodo: string
  estado: EstadoLiquidacion
  gastoComunMes: number
  totalPagar: number
}

export interface MiLiquidacion {
  id: number
  periodo: string
  unidadFuncionalIdentificador: string
  gastoComunMes: number
  coeficienteAplicado: number
  expensaBaseCalculada: number
  totalInfraccionesMes: number
  totalAmenitiesMes: number
  totalPagar: number
}

export interface HorarioOcupado {
  fecha: string
  horaInicio: string
  horaFin: string
}
