import { useEffect, type FormEventHandler, type ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { env } from '@/shared/config/env'
import { Logo } from '@/shared/ui/Logo'

interface AuthLayoutProps {
  /** Título de la pestaña. */
  tab: string
  title: string
  text: string
  onSubmit: FormEventHandler
  children: ReactNode
}

/** Pantallas de acceso: el logo a un lado y un formulario corto al otro. */
export function AuthLayout({ tab, title, text, onSubmit, children }: AuthLayoutProps) {
  useEffect(() => {
    document.title = `${tab} · ${env.appName}`
  }, [tab])

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { md: '1.1fr 1fr' },
        gridTemplateRows: { xs: 'auto 1fr', md: '1fr' },
        minHeight: '100dvh',
        bgcolor: 'background.paper',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          p: { xs: 4, md: 6 },
          bgcolor: 'primary.main',
          color: '#fff',
          clipPath: { md: 'polygon(0 0, 100% 0, calc(100% - 120px) 100%, 0 100%)' },
        }}
      >
        <Box sx={{ width: { xs: 150, md: 'min(380px, 62%)' }, mr: { md: 7 } }}>
          <Logo variant="mark" decorative sx={{ width: '100%' }} />
          <Logo variant="word" sx={{ width: '100%', mt: { xs: 2, md: 4 } }} />
        </Box>
      </Box>

      <Box
        component="main"
        sx={{
          display: 'grid',
          placeItems: { xs: 'start center', md: 'center' },
          p: { xs: 3, sm: 6 },
        }}
      >
        <Box
          component="form"
          noValidate
          onSubmit={onSubmit}
          sx={{ display: 'grid', gap: 2.5, width: '100%', maxWidth: 360 }}
        >
          <Box>
            <Typography variant="h1">{title}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {text}
            </Typography>
          </Box>
          {children}
        </Box>
      </Box>
    </Box>
  )
}
