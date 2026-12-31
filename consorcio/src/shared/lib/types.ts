// Tipos de la API (DTOs del backend).
export type Rol = 'ADMIN' | 'ENCARGADO' | 'PROPIETARIO' | 'INQUILINO'
export type EstadoPago = 'PENDIENTE' | 'PAGADO' | 'VENCIDO'
export type EstadoReserva = 'PENDIENTE' | 'CONFIRMADA' | 'CANCELADA'
export type EstadoInfraccion = 'PENDIENTE' | 'PAGADA' | 'ANULADA'
export type EstadoLiquidacion = 'BORRADOR' | 'PUBLICADA'

/** Respuesta de la API al ingresar, renovar la sesión o cambiar la contraseña. */
export interface Sesion {
  token: string
  refreshToken: string
  usuario: Usuario
}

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
  /** Porcentaje mensual por mora: 3 es 3 %. */
  interesMensualMora: number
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
  /** Capital que falta pagar. */
  saldo: number
  /** Interés por mora a hoy que falta pagar. */
  interes: number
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
  /** Desglose de la expensa; null en liquidaciones anteriores a la carga de gastos. */
  totalOrdinarias: number | null
  totalExtraordinarias: number | null
  totalFondoReserva: number | null
  /** Parte a cargo del propietario; el resto de la expensa es del inquilino. */
  totalPropietario: number | null
  totalInfraccionesMes: number
  totalAmenitiesMes: number
  totalPagar: number
  /** Lo que ya debía la unidad (negativo: a favor); no está sumado en totalPagar. */
  saldoAnterior: number | null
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
  /** Desglose de la expensa; null en liquidaciones anteriores a la carga de gastos. */
  totalOrdinarias: number | null
  totalExtraordinarias: number | null
  totalFondoReserva: number | null
  /** Parte a cargo del propietario; el resto de la expensa es del inquilino. */
  totalPropietario: number | null
  totalInfraccionesMes: number
  totalAmenitiesMes: number
  totalPagar: number
  /** Lo que ya debía la unidad (negativo: a favor); no está sumado en totalPagar. */
  saldoAnterior: number | null
}

export type MedioPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'DEPOSITO' | 'CHEQUE' | 'TARJETA' | 'OTRO'

/** Pago recibido de una unidad; su número es el del recibo. */
export interface Cobro {
  id: number
  numero: number
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  fecha: string
  monto: number
  medio: MedioPago
  observaciones: string | null
  registradoPor: string
  imputaciones: { concepto: string; capital: number; interes: number }[]
  /** Parte que todavía no se aplicó a ninguna deuda. */
  aFavor: number
  /** null si el recibo está vigente. */
  anulacion: { fecha: string; motivo: string; anuladoPor: string } | null
}

export interface Movimiento {
  id: number
  fecha: string
  tipo: 'DEUDA' | 'INTERES' | 'COBRO' | 'ANULACION'
  concepto: string
  debe: number | null
  haber: number | null
  saldo: number
  cobroId: number | null
}

export interface EstadoCuenta {
  unidadFuncionalId: number
  unidadFuncionalIdentificador: string
  /** Negativo: la unidad tiene saldo a favor. */
  saldo: number
  /** Parte del saldo que es interés por mora. */
  interes: number
  movimientos: Movimiento[]
}

export interface HorarioOcupado {
  fecha: string
  horaInicio: string
  horaFin: string
}

export type RubroGasto =
  | 'SUELDOS'
  | 'SERVICIOS_PUBLICOS'
  | 'MANTENIMIENTO'
  | 'REPARACIONES'
  | 'LIMPIEZA'
  | 'SEGUROS'
  | 'IMPUESTOS'
  | 'ADMINISTRACION'
  | 'BANCARIOS'
  | 'OTROS'
export type TipoGasto = 'ORDINARIO' | 'EXTRAORDINARIO' | 'FONDO_RESERVA'
export type PagadorGasto = 'PROPIETARIO' | 'INQUILINO'

export interface Proveedor {
  id: number
  nombre: string
  cuit: string | null
  servicio: string | null
  telefono: string | null
  email: string | null
}

export interface Gasto {
  id: number
  /** Mes en que se liquida, por ejemplo "2026-03". */
  periodo: string
  fecha: string
  descripcion: string
  monto: number
  rubro: RubroGasto
  tipo: TipoGasto
  pagador: PagadorGasto
  proveedorId: number | null
  proveedorNombre: string | null
  comprobanteNombre: string | null
}
