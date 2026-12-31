import { render } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { createStore } from '@/app/store'
import { emptySession, type SessionState } from '@/app/store/session'
import { client } from '@/shared/lib/http'
import type { Consorcio, Rol, Usuario } from '@/shared/lib/types'

export const makeUser = (rol: Rol): Usuario => ({
  id: 1,
  nombre: 'Ana',
  apellido: 'Paz',
  email: 'ana@test.com',
  rol,
  activo: true,
  consorcioIds: [1],
})

export const makeConsorcio = (id: number, nombre: string): Consorcio => ({
  id,
  nombre,
  direccion: 'Calle 123',
  ciudad: 'CABA',
  cuit: '30-12345678-9',
  activo: true,
  administracionId: 7,
  interesMensualMora: 0,
})

export interface ApiCall {
  method: string
  path: string
  consorcioId: string | undefined
  body: unknown
}

type Reply = unknown
/** Respuestas por "MÉTODO /ruta": un valor, una función o un error creado con fail(). */
export type Api = Record<string, Reply | ((call: ApiCall) => Reply)>

class Failure {
  readonly status: number
  readonly message: string
  constructor(status: number, message: string) {
    this.status = status
    this.message = message
  }
}
export const fail = (status: number, message: string) => new Failure(status, message)
export const pageOf = (...content: unknown[]) => ({ content, totalPages: 1 })

/** Reemplaza solo el transporte: interceptores, headers y manejo de errores son los reales. */
export function renderApp(
  path: string,
  rol: Rol | null,
  api: Api,
  session: Partial<SessionState> = {},
) {
  const calls: ApiCall[] = []
  client.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const header: unknown = config.headers.get('X-Consorcio-Id')
    const call: ApiCall = {
      method: (config.method ?? 'get').toUpperCase(),
      path: config.url ?? '',
      consorcioId: typeof header === 'string' ? header : undefined,
      body: typeof config.data === 'string' ? JSON.parse(config.data) : undefined,
    }
    calls.push(call)
    const key = `${call.method} ${call.path}`
    if (!(key in api)) throw new Error(`Falta respuesta para ${key}`)
    const entry = api[key]
    const reply: unknown = typeof entry === 'function' ? entry(call) : entry
    const failed = reply instanceof Failure
    const response = {
      status: failed ? reply.status : 200,
      statusText: '',
      headers: {},
      config,
      data: failed ? { message: reply.message, error: 'Error' } : { data: reply },
    }
    if (failed) throw new AxiosError('error', undefined, config, undefined, response)
    return response
  }

  const store = createStore(
    rol ? { ...emptySession, token: 'token', usuario: makeUser(rol), ...session } : emptySession,
  )
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { calls, store, router }
}
