import { useState } from 'react'
import { Avatar, Box, Divider, IconButton, Menu, MenuItem, Typography } from '@mui/material'
import { z } from 'zod'
import { useAppDispatch, useAppSelector, useCurrentUser } from '@/app/store'
import { loggedIn, loggedOut, profileUpdated } from '@/app/store/session'
import { fullName } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { roleLabels } from '@/shared/lib/labels'
import type { Sesion, Usuario } from '@/shared/lib/types'
import { requiredText } from '@/shared/lib/validation'
import { FormDialog } from '@/shared/ui/FormDialog'
import { useNotify } from '@/shared/ui/notify'

const profileSchema = z.object({
  nombre: requiredText('Ingresá tu nombre'),
  apellido: requiredText('Ingresá tu apellido'),
})
const passwordSchema = z
  .object({
    actual: z.string().min(1, 'Ingresá tu contraseña actual'),
    nueva: z.string().min(8, 'Usá al menos 8 caracteres'),
    repetida: z.string(),
  })
  .refine(({ nueva, repetida }) => nueva === repetida, {
    path: ['repetida'],
    message: 'No coincide con la contraseña nueva',
  })

export function UserMenu() {
  const usuario = useCurrentUser()
  const dispatch = useAppDispatch()
  const refreshToken = useAppSelector((state) => state.session.refreshToken)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [dialog, setDialog] = useState<'profile' | 'password' | null>(null)
  const notify = useNotify()
  const openDialog = (next: 'profile' | 'password') => {
    setAnchor(null)
    setDialog(next)
  }

  const logout = () => {
    // Si la API no responde, igual se sale en este dispositivo.
    if (refreshToken) {
      request('POST', '/auth/logout', { body: { refreshToken } }).catch(() => undefined)
    }
    dispatch(loggedOut())
  }

  return (
    <>
      <IconButton
        aria-label="Tu cuenta"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <Avatar
          sx={{
            width: 36,
            height: 36,
            bgcolor: 'primary.main',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          {usuario.nombre.charAt(0)}
          {usuario.apellido.charAt(0)}
        </Avatar>
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="h3" component="p">
            {fullName(usuario)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {usuario.email}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {roleLabels[usuario.rol]}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => openDialog('profile')}>Editar mis datos</MenuItem>
        <MenuItem onClick={() => openDialog('password')}>Cambiar contraseña</MenuItem>
        <MenuItem onClick={logout}>Cerrar sesión</MenuItem>
      </Menu>
      {dialog === 'profile' && (
        <FormDialog
          title="Editar mis datos"
          description="Para cambiar tu email, hablá con la administración."
          schema={profileSchema}
          fields={[
            { name: 'nombre', label: 'Nombre', half: true },
            { name: 'apellido', label: 'Apellido', half: true },
          ]}
          defaultValues={{ nombre: usuario.nombre, apellido: usuario.apellido }}
          submitLabel="Guardar cambios"
          onSubmit={async (body) => {
            dispatch(profileUpdated(await request<Usuario>('PUT', '/me', { body })))
            notify('Datos actualizados')
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'password' && (
        <FormDialog
          title="Cambiar contraseña"
          schema={passwordSchema}
          fields={[
            { name: 'actual', label: 'Contraseña actual', type: 'password' },
            {
              name: 'nueva',
              label: 'Contraseña nueva',
              type: 'password',
              helper: 'Al menos 8 caracteres',
              half: true,
            },
            { name: 'repetida', label: 'Repetila', type: 'password', half: true },
          ]}
          defaultValues={{ actual: '', nueva: '', repetida: '' }}
          submitLabel="Cambiar contraseña"
          onSubmit={async ({ actual, nueva }) => {
            // Las demás sesiones se cierran; esta sigue con la que devuelve la API.
            const session = await request<Sesion>('PUT', '/me/password', {
              body: { actual, nueva },
            })
            dispatch(loggedIn(session))
            notify('Contraseña actualizada')
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
