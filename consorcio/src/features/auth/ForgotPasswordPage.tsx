import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Link, TextField } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { z } from 'zod'
import { getErrorMessage, request } from '@/shared/lib/http'
import { requiredText } from '@/shared/lib/validation'
import { AuthLayout } from './AuthLayout'

const schema = z.object({
  email: requiredText('Ingresá tu email').pipe(z.email('Revisá el formato del email')),
})

export function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } })
  const send = useMutation({
    mutationFn: (body: z.infer<typeof schema>) =>
      request('POST', '/auth/forgot-password', { body }),
  })

  return (
    <AuthLayout
      tab="Recuperar contraseña"
      title="Recuperá tu contraseña"
      text="Te mandamos un link por email para que elijas una nueva."
      onSubmit={(event) => void handleSubmit((values) => send.mutate(values))(event)}
    >
      {send.isError && <Alert severity="error">{getErrorMessage(send.error)}</Alert>}
      {send.isSuccess ? (
        <Alert severity="success">
          Si el email está registrado, en unos minutos te llega el link. Vence en 1 hora.
        </Alert>
      ) : (
        <>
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
          <Button type="submit" variant="contained" size="large" loading={send.isPending}>
            Mandar link
          </Button>
        </>
      )}
      <Link component={RouterLink} to="/login">
        Volver al ingreso
      </Link>
    </AuthLayout>
  )
}
