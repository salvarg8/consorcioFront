import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import type { Usuario } from '@/shared/lib/types'
import { emptySession, sessionReducer, type SessionState } from './session'

const STORAGE_KEY = 'consorcio.session'

function loadSession(): SessionState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved
      ? { ...emptySession, ...(JSON.parse(saved) as Partial<SessionState>) }
      : emptySession
  } catch {
    return emptySession
  }
}

export function createStore(session: SessionState = loadSession()) {
  const store = configureStore({
    reducer: { session: sessionReducer },
    preloadedState: { session },
  })
  store.subscribe(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.getState().session))
  })
  return store
}

export type AppStore = ReturnType<typeof createStore>
type RootState = ReturnType<AppStore['getState']>

export const useAppDispatch = useDispatch.withTypes<AppStore['dispatch']>()
export const useAppSelector = useSelector.withTypes<RootState>()

/** Usuario de la sesión; solo para pantallas que ya están detrás del login. */
export function useCurrentUser(): Usuario {
  const usuario = useAppSelector((state) => state.session.usuario)
  if (!usuario) throw new Error('No hay una sesión iniciada')
  return usuario
}
