import { AxiosError, AxiosHeaders } from 'axios'
import { summarizePayments } from '@/features/dashboard/summary'
import { coefficientsMatch } from '@/features/units/coefficients'
import { formatDate, shiftPeriod } from '@/shared/lib/format'
import { getErrorMessage } from '@/shared/lib/http'
import type { Pago } from '@/shared/lib/types'

const pago = (unidad: number, monto: number, fechaVencimiento: string, pagado = false): Pago => ({
  id: Math.random(),
  unidadFuncionalId: unidad,
  unidadFuncionalIdentificador: `U${unidad}`,
  concepto: 'EXPENSAS',
  descripcion: null,
  monto,
  saldo: pagado ? 0 : monto,
  interes: 0,
  fechaVencimiento,
  estado: pagado ? 'PAGADO' : 'PENDIENTE',
  fechaPago: null,
})

it('resume los pagos del mes, lo pendiente y la deuda vencida por unidad', () => {
  const resumen = summarizePayments(
    [
      pago(1, 100, '2026-03-10', true),
      pago(1, 50, '2026-03-10'),
      { ...pago(2, 400, '2026-02-10'), saldo: 285, interes: 15 }, // Pagó una parte.
      pago(2, 200, '2026-01-10'),
      { ...pago(3, 100, '2026-03-15'), saldo: 70 }, // Vence hoy: todavía no está vencido.
      pago(3, 80, '2026-04-10'),
    ],
    '2026-03-15',
  )
  expect(resumen).toMatchObject({
    dueThisMonth: 250,
    collectedThisMonth: 130,
    pending: 700,
    overdue: 550,
  })
  expect(resumen.debts).toEqual([
    { unitId: 2, unit: 'U2', amount: 500, payments: 2 },
    { unitId: 1, unit: 'U1', amount: 50, payments: 1 },
  ])
})

it('compara la suma de coeficientes sin errores de punto flotante', () => {
  const units = (...values: number[]) => values.map((coeficiente) => ({ coeficiente }))
  expect(coefficientsMatch(units(0.1, 0.2, 0.7))).toBe(true)
  expect(coefficientsMatch(units(0.33333333, 0.33333333, 0.33333334))).toBe(true)
  expect(coefficientsMatch(units(0.5, 0.4999))).toBe(false)
})

it('maneja fechas y períodos sin correr el día', () => {
  expect(formatDate('2026-03-01')).toBe('01/03/2026')
  expect(shiftPeriod('2026-12', 1)).toBe('2027-01')
  expect(shiftPeriod('2026-01', -1)).toBe('2025-12')
})

it('muestra legibles los errores de validación de la API', () => {
  const config = { headers: new AxiosHeaders() }
  const error = new AxiosError('x', undefined, config, undefined, {
    status: 400,
    statusText: '',
    headers: {},
    config,
    data: { error: 'Validation Error', message: '{piso=El piso es obligatorio, monto=Falta, sí}' },
  })
  expect(getErrorMessage(error)).toBe('El piso es obligatorio. Falta, sí')
  expect(getErrorMessage(new AxiosError('Network Error'))).toMatch(/No se pudo conectar/)
})
