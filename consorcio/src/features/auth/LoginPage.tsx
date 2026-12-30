import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router-dom'
import { z } from 'zod'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { loggedIn } from '@/app/store/session'
import { env } from '@/shared/config/env'
import { getErrorMessage, request } from '@/shared/lib/http'
import type { Usuario } from '@/shared/lib/types'
import { Logo } from '@/shared/ui/Logo'

const schema = z.object({
  email: z.string().trim().min(1, 'Ingresá tu email').pipe(z.email('Revisá el formato del email')),
  password: z.string().min(1, 'Ingresá tu contraseña'),
})
type Credentials = z.infer<typeof schema>

export function LoginPage() {
  const dispatch = useAppDispatch()
  const { token, expired } = useAppSelector((state) => state.session)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Credentials>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })
  const login = useMutation({
    mutationFn: (credentials: Credentials) =>
      request<{ token: string; usuario: Usuario }>('POST', '/auth/login', { body: credentials }),
    onSuccess: (session) => dispatch(loggedIn(session)),
  })

  useEffect(() => {
    document.title = `Ingresar · ${env.appName}`
  }, [])

  if (token) return <Navigate to="/" replace />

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
          onSubmit={(event) => void handleSubmit((values) => login.mutate(values))(event)}
          sx={{ display: 'grid', gap: 2.5, width: '100%', maxWidth: 360 }}
        >
          <Box>
            <Typography variant="h1">Ingresá a {env.appName}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Usá el email con el que te registró la administración.
            </Typography>
          </Box>
          {login.isError ? (
            <Alert severity="error">{getErrorMessage(login.error)}</Alert>
          ) : (
            expired && <Alert severity="info">Tu sesión venció. Volvé a ingresar.</Alert>
          )}
          <TextField
            {...register('email')}
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            size="medium"
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
          />
          <TextField
            {...register('password')}
            id="password"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            size="medium"
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
          />
          <Button type="submit" variant="contained" size="large" loading={login.isPending}>
            Ingresar
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
