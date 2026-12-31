import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Sesion, Usuario } from '@/shared/lib/types'

export interface SessionState {
  token: string | null
  /** Pide otro token cuando vence el actual. */
  refreshToken: string | null
  usuario: Usuario | null
  /** Consorcio elegido en el selector; si no está entre los accesibles se usa el primero. */
  consorcioId: number | null
  expired: boolean
}

export const emptySession: SessionState = {
  token: null,
  refreshToken: null,
  usuario: null,
  consorcioId: null,
  expired: false,
}

const sessionSlice = createSlice({
  name: 'session',
  initialState: emptySession,
  reducers: {
    loggedIn: (state, { payload }: PayloadAction<Sesion>) => {
      state.token = payload.token
      state.refreshToken = payload.refreshToken
      state.usuario = payload.usuario
      state.expired = false
    },
    profileUpdated: (state, { payload }: PayloadAction<Usuario>) => {
      state.usuario = payload
    },
    loggedOut: () => emptySession,
    sessionExpired: () => ({ ...emptySession, expired: true }),
    consorcioSelected: (state, { payload }: PayloadAction<number>) => {
      state.consorcioId = payload
    },
  },
})

export const { loggedIn, loggedOut, sessionExpired, consorcioSelected, profileUpdated } =
  sessionSlice.actions
export const sessionReducer = sessionSlice.reducer
