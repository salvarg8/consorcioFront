import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { shiftPeriod, today } from '@/shared/lib/format'
import { fail, makeConsorcio, makeUser, pageOf, renderApp, type Api } from './renderApp'

const month = today().slice(0, 7)
const consorcios = [makeConsorcio(1, 'Torre Norte'), makeConsorcio(2, 'Torre Sur')]
const unit = (id: number, identificador: string, coeficiente: number) => ({
  id,
  identificador,
  coeficiente,
  piso: 1,
  descripcion: null,
  activa: true,
  consorcioId: 1,
  propietario: null,
  inquilino: null,
})
const home: Api = {
  'GET /consorcios': consorcios,
  'GET /payments': pageOf(),
  'GET /reservations': pageOf(),
  'GET /infractions': pageOf(),
}

describe('sesión', () => {
  it('sin sesión lleva al login y, al ingresar, muestra el inicio', async () => {
    const user = userEvent.setup()
    const { calls } = renderApp('/pagos', null, {
      ...home,
      'POST /auth/login': {
        token: 'nuevo',
        refreshToken: 'renovar',
        usuario: makeUser('ADMIN'),
      },
    })
    await user.type(await screen.findByLabelText('Email'), 'ana@test.com')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('heading', { name: 'Torre Norte' })).toBeInTheDocument()
    expect(calls[0]?.body).toEqual({ email: 'ana@test.com', password: 'secreta123' })
  })

  it('con credenciales incorrectas muestra el mensaje de la API y sigue en el login', async () => {
    const user = userEvent.setup()
    renderApp('/login', null, {
      'POST /auth/login': fail(401, 'Email o contraseña incorrectos'),
    })
    await user.type(await screen.findByLabelText('Email'), 'ana@test.com')
    await user.type(screen.getByLabelText('Contraseña'), 'mala')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Email o contraseña incorrectos')).toBeInTheDocument()
    expect(screen.queryByText(/sesión venció/)).not.toBeInTheDocument()
  })

  it('si la sesión vence, vuelve al login y lo explica', async () => {
    const { store } = renderApp('/', 'ADMIN', { 'GET /consorcios': fail(401, 'Vencida') })
    expect(await screen.findByText(/Tu sesión venció/)).toBeInTheDocument()
    expect(store.getState().session.token).toBeNull()
  })
})

describe('renovación de la sesión', () => {
  const renewed = { token: 'nuevo', refreshToken: 'renovar', usuario: makeUser('ADMIN') }

  it('ante un token vencido la renueva una sola vez y repite los pedidos', async () => {
    let valid = false
    const orExpired = (reply: unknown) => () => (valid ? reply : fail(401, 'Vencida'))
    const { calls, store } = renderApp(
      '/',
      'ADMIN',
      {
        ...Object.fromEntries(Object.entries(home).map(([key, value]) => [key, orExpired(value)])),
        'POST /auth/refresh': () => {
          valid = true
          return renewed
        },
      },
      { refreshToken: 'renovar' },
    )
    expect(await screen.findByRole('heading', { name: 'Torre Norte' })).toBeInTheDocument()
    expect(store.getState().session.token).toBe('nuevo')
    const renewals = calls.filter(({ path }) => path === '/auth/refresh')
    expect(renewals.map(({ body }) => body)).toEqual([{ refreshToken: 'renovar' }])
  })

  it('si la API la rechaza vuelve al login', async () => {
    renderApp(
      '/',
      'ADMIN',
      { 'GET /consorcios': fail(401, 'Vencida'), 'POST /auth/refresh': fail(401, 'Vencida') },
      { refreshToken: 'renovar' },
    )
    expect(await screen.findByText(/Tu sesión venció/)).toBeInTheDocument()
  })

  it('si la API no responde conserva la sesión', async () => {
    const { calls, store } = renderApp(
      '/',
      'ADMIN',
      { 'GET /consorcios': fail(401, 'Vencida'), 'POST /auth/refresh': fail(503, 'Caída') },
      { refreshToken: 'renovar' },
    )
    await waitFor(() => expect(calls.some(({ path }) => path === '/auth/refresh')).toBe(true))
    expect(store.getState().session.token).toBe('token')
  })

  it('al salir también la cierra en la API', async () => {
    const user = userEvent.setup()
    const { calls } = renderApp(
      '/',
      'ADMIN',
      { ...home, 'POST /auth/logout': null },
      { refreshToken: 'renovar' },
    )
    await user.click(await screen.findByRole('button', { name: 'Tu cuenta' }))
    await user.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }))
    expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeInTheDocument()
    expect(calls.at(-1)).toMatchObject({ path: '/auth/logout', body: { refreshToken: 'renovar' } })
  })
})

describe('contraseña olvidada', () => {
  it('pide el link desde el login', async () => {
    const user = userEvent.setup()
    const { calls } = renderApp('/login', null, { 'POST /auth/forgot-password': null })
    await user.click(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' }))
    expect(await screen.findByRole('button', { name: 'Mandar link' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Email'), 'ana@test.com')
    await user.click(screen.getByRole('button', { name: 'Mandar link' }))
    expect(await screen.findByText(/Si el email está registrado/)).toBeInTheDocument()
    expect(calls[0]?.body).toEqual({ email: 'ana@test.com' })
  })

  it('define la contraseña con el token del link', async () => {
    const user = userEvent.setup()
    const { calls } = renderApp('/nueva-clave#abc', null, { 'POST /auth/reset-password': null })
    await user.type(await screen.findByLabelText('Contraseña nueva'), 'clave-nueva')
    await user.type(screen.getByLabelText('Repetila'), 'clave-nueva')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    expect(await screen.findByText('Listo, ya podés ingresar.')).toBeInTheDocument()
    expect(calls[0]?.body).toEqual({ token: 'abc', password: 'clave-nueva' })
  })
})

describe('permisos', () => {
  it('un propietario no ve ni abre las pantallas de gestión', async () => {
    const { router } = renderApp('/usuarios', 'PROPIETARIO', {
      'GET /consorcios': consorcios,
      'GET /me/units': pageOf(),
      'GET /me/payments': pageOf(),
      'GET /me/reservations': pageOf(),
    })
    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.queryByRole('link', { name: 'Pagos' })).not.toBeInTheDocument()
  })

  it('un encargado ve las unidades pero no puede modificarlas', async () => {
    renderApp('/unidades', 'ENCARGADO', {
      'GET /consorcios': consorcios,
      'GET /units': pageOf(unit(1, '1A', 1)),
    })
    expect(await screen.findByRole('cell', { name: '1A' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nueva unidad' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Eliminar/ })).not.toBeInTheDocument()
  })
})

it('al cambiar de consorcio pide los datos del elegido', async () => {
  const user = userEvent.setup()
  const { calls } = renderApp('/unidades', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /units': ({ consorcioId }: { consorcioId: string | undefined }) =>
      pageOf(unit(1, consorcioId === '2' ? 'Sur-1' : 'Norte-1', 1)),
  })
  expect(await screen.findByRole('cell', { name: 'Norte-1' })).toBeInTheDocument()
  await user.click(screen.getByRole('combobox', { name: 'Consorcio' }))
  await user.click(screen.getByRole('option', { name: 'Torre Sur' }))

  expect(await screen.findByRole('cell', { name: 'Sur-1' })).toBeInTheDocument()
  expect(screen.queryByRole('cell', { name: 'Norte-1' })).not.toBeInTheDocument()
  expect(calls.at(-1)?.consorcioId).toBe('2')
})

it('trae todas las páginas de un listado', async () => {
  let page = 0
  renderApp('/unidades', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /units': () => ({ content: [unit(++page, `U${page}`, 0.5)], totalPages: 2 }),
  })
  expect(await screen.findByRole('cell', { name: 'U1' })).toBeInTheDocument()
  expect(screen.getByRole('cell', { name: 'U2' })).toBeInTheDocument()
})

it('valida y crea una unidad con los números convertidos', async () => {
  const user = userEvent.setup()
  const { calls } = renderApp('/unidades', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /units': pageOf(unit(1, '1A', 0.4)),
    'POST /units': {},
  })
  expect(await screen.findByText(/coeficientes suman 40,00/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Nueva unidad' }))
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: 'Crear unidad' }))
  expect(await within(dialog).findByText('Ingresá el piso')).toBeInTheDocument()

  await user.type(within(dialog).getByLabelText('Identificador'), '2B')
  await user.type(within(dialog).getByLabelText('Piso'), '2')
  await user.type(within(dialog).getByLabelText('Coeficiente'), '0.6')
  await user.click(within(dialog).getByRole('button', { name: 'Crear unidad' }))

  expect(await screen.findByText('Unidad creada')).toBeInTheDocument()
  expect(calls.find(({ method }) => method === 'POST')).toMatchObject({
    consorcioId: '1',
    body: { identificador: '2B', piso: 2, coeficiente: 0.6, descripcion: null },
  })
})

it('si la API rechaza el alta, el diálogo queda abierto con el motivo', async () => {
  const user = userEvent.setup()
  renderApp('/usuarios', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /users': pageOf({ ...makeUser('PROPIETARIO'), id: 5, nombre: 'Leo' }),
    'PUT /users/5': fail(400, 'El nuevo email ya está en uso'),
  })
  await user.click(await screen.findByRole('button', { name: 'Editar: Leo Paz' }))
  await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
  expect(await screen.findByText('El nuevo email ya está en uso')).toBeInTheDocument()
  expect(screen.getByLabelText('Nombre')).toHaveValue('Leo')
})

it('permite dejar una unidad sin inquilino', async () => {
  const user = userEvent.setup()
  const tenant = { ...makeUser('INQUILINO'), id: 6, nombre: 'Leo' }
  const { calls } = renderApp('/unidades', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /units': pageOf({ ...unit(1, '1A', 1), inquilino: tenant }),
    'GET /users': pageOf(tenant),
    'DELETE /units/1/tenant': {},
  })
  await user.click(await screen.findByRole('button', { name: 'Asignar personas: 1A' }))
  await user.click(await screen.findByRole('combobox', { name: 'Inquilino' }))
  await user.click(screen.getByRole('option', { name: 'Sin asignar' }))
  await user.click(screen.getByRole('button', { name: 'Guardar' }))

  expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
  expect(calls.filter(({ method }) => method !== 'GET').map(({ path }) => path)).toEqual([
    '/units/1/tenant',
  ])
})

const expense = (id: number, monto: number) => ({
  id,
  periodo: month,
  fecha: `${month}-01`,
  descripcion: `Gasto ${id}`,
  monto,
  rubro: 'OTROS',
  tipo: 'ORDINARIO',
  pagador: 'INQUILINO',
  proveedorId: null,
  proveedorNombre: null,
  comprobanteNombre: null,
})

it('carga un gasto del mes y le adjunta el comprobante', async () => {
  const user = userEvent.setup()
  const old = { ...expense(1, 500), descripcion: 'De otro mes', periodo: shiftPeriod(month, -1) }
  const expenses: object[] = [old]
  const { calls } = renderApp('/gastos', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /settlements': [],
    'GET /providers': pageOf({ id: 8, nombre: 'Ascensores Sur' }),
    'GET /expenses': () => pageOf(...expenses),
    'POST /expenses': () => {
      expenses.push({ ...expense(2, 1500.5), descripcion: 'Abono ascensor' })
      return expenses[1]
    },
    'POST /expenses/2/receipt': fail(400, 'El archivo debe ser un PDF, JPG o PNG'),
  })
  await user.click(await screen.findByRole('button', { name: 'Nuevo gasto' }))
  await user.type(screen.getByLabelText('Qué se pagó'), 'Abono ascensor')
  await user.type(screen.getByLabelText('Monto ($)'), '1500.50')
  await user.click(screen.getByRole('combobox', { name: 'Rubro' }))
  await user.click(screen.getByRole('option', { name: 'Mantenimiento' }))
  await user.click(screen.getByRole('combobox', { name: 'Proveedor' }))
  await user.click(screen.getByRole('option', { name: 'Ascensores Sur' }))
  await user.click(screen.getByRole('button', { name: 'Cargar gasto' }))
  await user.click(
    await screen.findByRole('button', { name: 'Adjuntar comprobante: Abono ascensor' }),
  )
  expect(screen.queryByText('De otro mes')).not.toBeInTheDocument()
  expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({
    periodo: month,
    fecha: today(),
    descripcion: 'Abono ascensor',
    monto: 1500.5,
    rubro: 'MANTENIMIENTO',
    proveedorId: 8,
    tipo: 'ORDINARIO',
    pagador: null,
  })

  await user.upload(
    screen.getByLabelText('Archivo del comprobante'),
    new File(['x'], 'factura.pdf', { type: 'application/pdf' }),
  )
  expect(await screen.findByText('El archivo debe ser un PDF, JPG o PNG')).toBeInTheDocument()
})

it('los gastos de un mes publicado no se pueden cambiar', async () => {
  renderApp('/gastos', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /settlements': [
      { id: 1, periodo: month, estado: 'PUBLICADA', gastoComunMes: 500, totalPagar: 500 },
    ],
    'GET /providers': pageOf(),
    'GET /expenses': pageOf(expense(1, 500)),
  })
  expect(await screen.findByText(/ya está publicado/)).toBeInTheDocument()
  expect(await screen.findByText('Gasto 1')).toBeInTheDocument()
  for (const name of ['Nuevo gasto', 'Editar: Gasto 1', 'Eliminar: Gasto 1']) {
    expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
  }
})

it('genera y publica la liquidación del mes', async () => {
  const user = userEvent.setup()
  let liquidacion: object | null = null
  const { calls } = renderApp('/liquidaciones', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /expenses': pageOf(expense(1, 700), expense(2, 300)),
    'GET /settlements': [],
    [`GET /settlements/${month}`]: () => liquidacion ?? fail(404, 'No encontrada'),
    [`GET /settlements/${shiftPeriod(month, -1)}`]: fail(404, 'No encontrada'),
    'POST /settlements/generate': () => {
      liquidacion = {
        id: 9,
        consorcioId: 1,
        periodo: month,
        gastoComunMes: 1000,
        estado: 'BORRADOR',
        detalles: [
          {
            id: 1,
            unidadFuncionalId: 1,
            unidadFuncionalIdentificador: '1A',
            coeficienteAplicado: 1,
            expensaBaseCalculada: 1000,
            totalOrdinarias: 800,
            totalExtraordinarias: 200,
            totalFondoReserva: 0,
            totalPropietario: 200,
            totalInfraccionesMes: 200,
            totalAmenitiesMes: 0,
            totalPagar: 1200,
            saldoAnterior: 350,
          },
        ],
      }
      return liquidacion
    },
    'POST /settlements/9/publish': () => {
      liquidacion = { ...liquidacion, estado: 'PUBLICADA' }
      return liquidacion
    },
  })
  await user.click(await screen.findByRole('button', { name: 'Generar liquidación' }))
  await user.click(screen.getByRole('button', { name: 'Generar borrador' }))

  await user.click(await screen.findByRole('button', { name: 'Publicar' }))
  expect(screen.getByText(/^Extraordinaria/)).toHaveTextContent('200,00')
  expect(screen.getByText(/^Debía/)).toHaveTextContent('350,00')
  await user.click(screen.getByRole('button', { name: 'Publicar liquidación' }))
  expect(await screen.findByText('Publicada')).toBeInTheDocument()
  expect(
    await screen.findByRole('button', { name: `Descargar PDF: ${month}, unidad 1A` }),
  ).toBeInTheDocument()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument(),
  )
  expect(calls.find(({ path }) => path.endsWith('/generate'))?.body).toEqual({
    periodo: month,
  })
  expect(calls.find(({ path }) => path.endsWith('/publish'))?.body).toEqual({
    generarPagosPendientes: true,
    fechaVencimiento: `${shiftPeriod(month, 1)}-10`,
  })
})

const cobro = {
  id: 31,
  numero: 12,
  unidadFuncionalId: 4,
  unidadFuncionalIdentificador: '4C',
  fecha: today(),
  monto: 1200,
  medio: 'EFECTIVO',
  observaciones: null,
  registradoPor: 'Ana Paz',
  imputaciones: [{ concepto: 'Expensas 2026-01', capital: 1000, interes: 50 }],
  aFavor: 150,
  anulacion: null,
}

it('registra el pago de una unidad por lo que debe y muestra el recibo', async () => {
  const user = userEvent.setup()
  const debt = (id: number, saldo: number, interes: number) => ({
    id,
    unidadFuncionalId: 4,
    unidadFuncionalIdentificador: '4C',
    concepto: `Deuda ${id}`,
    descripcion: null,
    monto: 1000,
    saldo,
    interes,
    fechaVencimiento: '2026-01-10',
    estado: 'PENDIENTE',
    fechaPago: null,
  })
  const { calls } = renderApp('/pagos', 'ENCARGADO', {
    'GET /consorcios': consorcios,
    'GET /units': pageOf(unit(4, '4C', 1)),
    'GET /payments': pageOf(debt(1, 1000, 50), debt(2, 100.1, 0.2)),
    'POST /collections': cobro,
    'GET /collections/31': cobro,
  })
  await user.click(
    await screen.findByRole('button', { name: 'Registrar pago: Deuda 1, unidad 4C' }),
  )
  expect(screen.getByLabelText('Monto ($)')).toHaveValue(1150.3)
  await user.clear(screen.getByLabelText('Monto ($)'))
  await user.type(screen.getByLabelText('Monto ($)'), '1200')
  await user.click(screen.getByRole('combobox', { name: 'Medio de pago' }))
  await user.click(screen.getByRole('option', { name: 'Efectivo' }))
  await user.click(screen.getByRole('button', { name: 'Registrar pago' }))

  expect(await screen.findByRole('heading', { name: 'Recibo N.º 12' })).toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Expensas 2026-01/ })).toHaveTextContent('1.000,00')
  expect(screen.getByRole('row', { name: /Saldo a favor/ })).toHaveTextContent('150,00')
  expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({
    unidadFuncionalId: 4,
    monto: 1200,
    fecha: today(),
    medio: 'EFECTIVO',
    observaciones: null,
  })
})

it('la administración anula un recibo con su motivo', async () => {
  const user = userEvent.setup()
  let recibo: object = cobro
  const { calls } = renderApp('/recibos/31', 'ADMIN', {
    'GET /consorcios': consorcios,
    'GET /collections/31': () => recibo,
    'POST /collections/31/void': () => {
      recibo = {
        ...cobro,
        anulacion: { fecha: today(), motivo: 'Monto mal cargado', anuladoPor: 'Ana Paz' },
      }
      return recibo
    },
  })
  await user.click(await screen.findByRole('button', { name: 'Anular' }))
  await user.click(screen.getByRole('button', { name: 'Anular recibo' }))
  expect(await screen.findByText('Contá por qué se anula')).toBeInTheDocument()
  await user.type(screen.getByLabelText('Motivo'), 'Monto mal cargado')
  await user.click(screen.getByRole('button', { name: 'Anular recibo' }))

  expect(await screen.findByText(/Motivo: Monto mal cargado/)).toBeInTheDocument()
  expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({
    motivo: 'Monto mal cargado',
  })
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument(),
  )
})

it('el encargado ve el recibo sin poder anularlo', async () => {
  renderApp('/recibos/31', 'ENCARGADO', {
    'GET /consorcios': consorcios,
    'GET /collections/31': cobro,
  })
  expect(await screen.findByRole('button', { name: 'Imprimir' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument()
})

it('un propietario ve la cuenta de su unidad y abre el recibo', async () => {
  const user = userEvent.setup()
  renderApp('/mis-expensas', 'PROPIETARIO', {
    'GET /consorcios': consorcios,
    'GET /me/payments': pageOf(),
    'GET /me/settlements': pageOf(),
    'GET /me/units': pageOf(unit(4, '4C', 1)),
    'GET /units/4/account': {
      unidadFuncionalId: 4,
      unidadFuncionalIdentificador: '4C',
      saldo: -150,
      interes: 0,
      movimientos: [
        {
          id: 1,
          fecha: '2026-01-01',
          tipo: 'DEUDA',
          concepto: 'Expensas 2026-01',
          debe: 1050,
          haber: null,
          saldo: 1050,
          cobroId: null,
        },
        {
          id: 2,
          fecha: today(),
          tipo: 'COBRO',
          concepto: 'Recibo 12',
          debe: null,
          haber: 1200,
          saldo: -150,
          cobroId: 31,
        },
      ],
    },
    'GET /collections/31': cobro,
  })
  expect(await screen.findByText('Saldo a favor')).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Ver recibo 12' }))
  expect(await screen.findByRole('heading', { name: 'Recibo N.º 12' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ver cuenta' })).toHaveAttribute('href', '/mis-expensas')
})

it('un inquilino reserva para su unidad viendo los horarios ocupados', async () => {
  const user = userEvent.setup()
  const { calls } = renderApp('/mis-reservas', 'INQUILINO', {
    'GET /consorcios': consorcios,
    'GET /me/units': pageOf(unit(4, '4C', 1)),
    'GET /me/reservations': pageOf(),
    'GET /amenities': pageOf({
      id: 3,
      nombre: 'SUM',
      descripcion: null,
      capacidadMaxima: 20,
      costo: 0,
      habilitado: true,
      consorcioId: 1,
      horaApertura: '09:00:00',
      horaCierre: '22:00:00',
      anticipacionMaximaDias: null,
      maxReservasMesPorUnidad: null,
      bloqueaMorosos: false,
    }),
    'GET /amenities/3/availability': [
      { fecha: today(), horaInicio: '12:00:00', horaFin: '16:00:00' },
    ],
    'POST /reservations': fail(400, 'Ya existe una reserva que se superpone'),
  })
  await user.click(await screen.findByRole('button', { name: 'Nueva reserva' }))
  await user.click(await screen.findByRole('combobox', { name: 'Amenity' }))
  await user.click(screen.getByRole('option', { name: 'SUM (sin cargo)' }))
  fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: today() } })
  expect(await screen.findByText('Ocupado ese día: 12:00 a 16:00.')).toBeInTheDocument()
  expect(screen.getByText('SUM: de 09:00 a 22:00.')).toBeInTheDocument()

  fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '15:00' } })
  fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '17:00' } })
  await user.click(screen.getByRole('button', { name: 'Crear reserva' }))
  expect(await screen.findByText('Ya existe una reserva que se superpone')).toBeInTheDocument()
  expect(calls.find(({ method }) => method === 'POST')?.body).toMatchObject({
    amenityId: 3,
    unidadFuncionalId: 4,
    horaInicio: '15:00',
  })
})

it('no cambia la contraseña si la repetición no coincide', async () => {
  const user = userEvent.setup()
  const { calls } = renderApp('/', 'ADMIN', {
    ...home,
    'PUT /me/password': { token: 'nuevo', refreshToken: 'otro', usuario: makeUser('ADMIN') },
  })
  await user.click(await screen.findByRole('button', { name: 'Tu cuenta' }))
  await user.click(screen.getByRole('menuitem', { name: 'Cambiar contraseña' }))
  await user.type(screen.getByLabelText('Contraseña actual'), 'clave-vieja')
  await user.type(screen.getByLabelText('Contraseña nueva'), 'clave-nueva')
  await user.type(screen.getByLabelText('Repetila'), 'otra')
  await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
  expect(await screen.findByText('No coincide con la contraseña nueva')).toBeInTheDocument()
  expect(calls.some(({ method }) => method === 'PUT')).toBe(false)

  await user.clear(screen.getByLabelText('Repetila'))
  await user.type(screen.getByLabelText('Repetila'), 'clave-nueva')
  await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
  expect(await screen.findByText('Contraseña actualizada')).toBeInTheDocument()
  expect(calls.find(({ method }) => method === 'PUT')?.body).toEqual({
    actual: 'clave-vieja',
    nueva: 'clave-nueva',
  })
})
