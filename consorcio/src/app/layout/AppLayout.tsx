import { Suspense, useState } from 'react'
import { Box, Drawer, IconButton, MenuItem, TextField, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { useQuery } from '@tanstack/react-query'
import { Outlet } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { consorcioSelected } from '@/app/store/session'
import { ActiveConsorcioContext } from '@/shared/lib/activeConsorcio'
import { request } from '@/shared/lib/http'
import type { Consorcio } from '@/shared/lib/types'
import { EmptyState, ErrorState, Loading } from '@/shared/ui/Feedback'
import { Sidebar } from './Sidebar'
import { UserMenu } from './UserMenu'

const SIDEBAR_WIDTH = 248

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const dispatch = useAppDispatch()
  const selectedId = useAppSelector((state) => state.session.consorcioId)
  const { data, error, refetch } = useQuery({
    queryKey: ['consorcios'],
    queryFn: ({ signal }) => request<Consorcio[]>('GET', '/consorcios', { signal }),
  })
  const consorcios = data ?? []
  const active = consorcios.find(({ id }) => id === selectedId) ?? consorcios[0]

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box
        sx={{
          display: { xs: 'none', lg: 'block' },
          displayPrint: 'none',
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          height: '100dvh',
        }}
      >
        <Sidebar />
      </Box>
      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sx={{ display: { lg: 'none' } }}
        slotProps={{ paper: { sx: { width: SIDEBAR_WIDTH } } }}
      >
        <Sidebar onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            display: 'flex',
            displayPrint: 'none',
            alignItems: 'center',
            gap: 1,
            minHeight: 68,
            px: { xs: 1.5, sm: 4 },
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <IconButton
            aria-label="Abrir menú"
            onClick={() => setMenuOpen(true)}
            sx={{ display: { lg: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          {active && consorcios.length > 1 ? (
            <TextField
              select
              label="Consorcio"
              value={active.id}
              onChange={(event) => dispatch(consorcioSelected(Number(event.target.value)))}
              sx={{ maxWidth: 320 }}
            >
              {consorcios.map(({ id, nombre }) => (
                <MenuItem key={id} value={id}>
                  {nombre}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <Typography variant="h3" component="p" noWrap>
              {active?.nombre}
            </Typography>
          )}
          <Box sx={{ ml: 'auto' }}>
            <UserMenu />
          </Box>
        </Box>

        <Box component="main" sx={{ p: { xs: 2, sm: 4 }, maxWidth: 1280 }}>
          {active ? (
            <ActiveConsorcioContext.Provider value={active}>
              {/* Al cambiar de consorcio se reinician búsquedas, páginas y diálogos abiertos. */}
              <Suspense key={active.id} fallback={<Loading />}>
                <Outlet />
              </Suspense>
            </ActiveConsorcioContext.Provider>
          ) : data ? (
            <EmptyState title="Todavía no tenés un consorcio asignado">
              Pedile a la administración que te asigne uno y volvé a entrar.
            </EmptyState>
          ) : error ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <Loading />
          )}
        </Box>
      </Box>
    </Box>
  )
}
