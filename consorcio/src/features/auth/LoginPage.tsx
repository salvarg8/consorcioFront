import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Link, TextField } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { loggedIn } from '@/app/store/session'
import { env } from '@/shared/config/env'
import { getErrorMessage, request } from '@/shared/lib/http'
import type { Sesion } from '@/shared/lib/types'
import { AuthLayout } from './AuthLayout'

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
      request<Sesion>('POST', '/auth/login', { body: credentials }),
    onSuccess: (session) => dispatch(loggedIn(session)),
  })

  if (token) return <Navigate to="/" replace />

  return (
    <AuthLayout
      tab="Ingresar"
      title={`Ingresá a ${env.appName}`}
      text="Usá el email con el que te registró la administración."
      onSubmit={(event) => void handleSubmit((values) => login.mutate(values))(event)}
    >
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
      <Link component={RouterLink} to="/olvide-clave">
        ¿Olvidaste tu contraseña?
      </Link>
    </AuthLayout>
  )
}
