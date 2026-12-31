import axios, { isAxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/shared/config/env'
import type { Sesion } from './types'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Ya se repitió con un token nuevo: si vuelve a fallar no se insiste. */
    retried?: boolean
  }
}

interface ApiResponse<T> {
  data: T
}

interface Page<T> {
  content: T[]
  totalPages: number
}

interface RequestOptions {
  consorcioId?: number
  body?: unknown
  params?: Record<string, string | number>
  signal?: AbortSignal
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export const client = axios.create({ baseURL: env.apiBaseUrl })

interface SessionAccess {
  getToken: () => string | null
  getRefreshToken: () => string | null
  onRefreshed: (session: Sesion) => void
  onExpired: () => void
}

/** Conecta el cliente con la sesión sin que este módulo dependa del store. */
export function configureHttp(session: SessionAccess) {
  // Si varios pedidos vencen juntos, la sesión se renueva una sola vez.
  let refreshing: Promise<void> | null = null
  const refresh = () => {
    const refreshToken = session.getRefreshToken()
    refreshing ??= request<Sesion>('POST', '/auth/refresh', { body: { refreshToken } })
      .then((renewed) => {
        // Pudo cerrarla mientras tanto.
        if (session.getRefreshToken() === refreshToken) session.onRefreshed(renewed)
      })
      .finally(() => (refreshing = null))
    return refreshing
  }

  client.interceptors.request.clear()
  client.interceptors.response.clear()
  client.interceptors.request.use((config) => {
    const token = session.getToken()
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
    return config
  })
  client.interceptors.response.use(undefined, async (error: unknown) => {
    const config = isAxiosError(error) ? error.config : undefined
    // Los 401 de /auth son credenciales incorrectas, no un token vencido.
    if (getStatus(error) !== 401 || !session.getToken() || !config || isAuth(config)) throw error
    if (config.retried || !session.getRefreshToken()) {
      session.onExpired()
      throw error
    }
    // Otro pedido pudo renovarla mientras este viajaba.
    if (config.headers.get('Authorization') === `Bearer ${session.getToken()}`) {
      try {
        await refresh()
      } catch (refreshError) {
        // Sin conexión la sesión puede seguir siendo válida: solo se cierra si la API la rechaza.
        if (getStatus(refreshError) === 401) session.onExpired()
        throw refreshError
      }
    }
    if (!session.getToken()) throw error
    return client.request({ ...config, retried: true })
  })
}

const isAuth = ({ url }: InternalAxiosRequestConfig) => Boolean(url?.startsWith('/auth/'))

export async function request<T>(
  method: Method,
  path: string,
  { consorcioId, body, params, signal }: RequestOptions = {},
): Promise<T> {
  const response = await client.request<ApiResponse<T>>({
    method,
    url: path,
    data: body,
    params,
    ...(signal && { signal }),
    headers: consorcioId === undefined ? {} : { 'X-Consorcio-Id': String(consorcioId) },
  })
  return response.data.data
}

/** Descarga un archivo con la sesión actual: un enlace común no enviaría el token. */
export async function download(path: string, consorcioId: number, fileName: string) {
  const { data } = await client.request<Blob>({
    method: 'GET',
    url: path,
    responseType: 'blob',
    headers: { 'X-Consorcio-Id': String(consorcioId) },
  })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Con margen: algunos navegadores leen la URL después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const PAGE_SIZE = 500

/**
 * Trae todas las páginas. La API todavía no filtra ni busca, así que las tablas y los totales
 * necesitan la lista completa para no mostrar resultados parciales.
 */
export async function fetchAll<T>(
  path: string,
  consorcioId: number,
  signal?: AbortSignal,
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 0; ; page++) {
    const result = await request<Page<T>>('GET', path, {
      consorcioId,
      params: { page, size: PAGE_SIZE, sort: 'id,desc' },
      ...(signal && { signal }),
    })
    rows.push(...result.content)
    if (page + 1 >= result.totalPages) return rows
  }
}

export function getStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

export function getErrorMessage(error: unknown): string {
  if (!isAxiosError<{ message?: string; error?: string }>(error)) {
    return 'Algo salió mal. Probá de nuevo.'
  }
  const { response } = error
  // El proxy de Vite responde 500 sin cuerpo cuando el backend está apagado.
  if (!response || !response.data?.message) {
    return 'No se pudo conectar con el servidor. Revisá que esté en marcha y probá de nuevo.'
  }
  const { message, error: kind } = response.data
  // La API manda los errores de validación como "{campo=mensaje, campo=mensaje}".
  return kind === 'Validation Error'
    ? message
        .slice(1, -1)
        .split(/(?:^|, )\w+=/)
        .filter(Boolean)
        .join('. ')
    : message
}
