import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Link, TextField } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { getErrorMessage, request } from '@/shared/lib/http'
import { AuthLayout } from './AuthLayout'

const schema = z
  .object({
    password: z.string().min(8, 'Usá al menos 8 caracteres'),
    repetida: z.string(),
  })
  .refine(({ password, repetida }) => password === repetida, {
    path: ['repetida'],
    message: 'No coincide con la contraseña nueva',
  })

/** Destino de los links de invitación y de recuperación: /nueva-clave#token. */
export function NewPasswordPage() {
  const token = useLocation().hash.slice(1)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { password: '', repetida: '' } })
  const save = useMutation({
    mutationFn: ({ password }: z.infer<typeof schema>) =>
      request('POST', '/auth/reset-password', { body: { token, password } }),
  })

  return (
    <AuthLayout
      tab="Nueva contraseña"
      title="Elegí tu contraseña"
      text="La vas a usar para ingresar con tu email."
      onSubmit={(event) => void handleSubmit((values) => save.mutate(values))(event)}
    >
      {!token && (
        <Alert severity="error">Al link le falta una parte. Abrilo de nuevo desde el email.</Alert>
      )}
      {save.isError && <Alert severity="error">{getErrorMessage(save.error)}</Alert>}
      {save.isSuccess && <Alert severity="success">Listo, ya podés ingresar.</Alert>}
      {token && !save.isSuccess && (
        <>
          <TextField
            {...register('password')}
            id="password"
            label="Contraseña nueva"
            type="password"
            autoComplete="new-password"
            size="medium"
            error={Boolean(errors.password)}
            helperText={errors.password?.message ?? 'Al menos 8 caracteres'}
          />
          <TextField
            {...register('repetida')}
            id="repetida"
            label="Repetila"
            type="password"
            autoComplete="new-password"
            size="medium"
            error={Boolean(errors.repetida)}
            helperText={errors.repetida?.message}
          />
          <Button type="submit" variant="contained" size="large" loading={save.isPending}>
            Guardar contraseña
          </Button>
        </>
      )}
      <Link component={RouterLink} to={save.isSuccess ? '/login' : '/olvide-clave'}>
        {save.isSuccess ? 'Ir al ingreso' : 'Pedir otro link'}
      </Link>
    </AuthLayout>
  )
}
