import { useState, type ReactNode } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { configureHttp, getStatus } from '@/shared/lib/http'
import type { AppStore } from '../store'
import { sessionExpired } from '../store/session'
import { theme } from '../theme/theme'
import { NotifyProvider } from './NotifyProvider'

function createQueryClient(store: AppStore) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Los 4xx no se arreglan reintentando.
        retry: (failures, error) => (getStatus(error) ?? 500) >= 500 && failures < 1,
      },
    },
  })
  configureHttp({
    getToken: () => store.getState().session.token,
    onExpired: () => store.dispatch(sessionExpired()),
  })
  // Al cerrar la sesión no pueden quedar datos para quien entre después.
  let token = store.getState().session.token
  store.subscribe(() => {
    const next = store.getState().session.token
    if (next !== token) queryClient.clear()
    token = next
  })
  return queryClient
}

export function AppProviders({ store, children }: { store: AppStore; children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(store))
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <NotifyProvider>{children}</NotifyProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </Provider>
  )
}
