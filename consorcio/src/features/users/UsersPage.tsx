import { useState } from 'react'
import { Button } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import { z } from 'zod'
import { useCurrentUser } from '@/app/store'
import { fullName } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { roleLabels, toOptions } from '@/shared/lib/labels'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Usuario } from '@/shared/lib/types'
import { requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'

const password = z.string().min(8, 'Usá al menos 8 caracteres')
const createSchema = z.object({
  nombre: requiredText('Ingresá el nombre'),
  apellido: requiredText('Ingresá el apellido'),
  email: requiredText('Ingresá el email').pipe(z.email('Revisá el formato del email')),
  rol: requiredText('Elegí un rol'),
  password,
})
const editSchema = createSchema.extend({
  // Vacía: se conserva la contraseña actual.
  password: z.union([z.literal(''), password]).transform((value) => value || null),
})
type UserForm = z.infer<typeof createSchema> | z.infer<typeof editSchema>

export function UsersPage() {
  const me = useCurrentUser()
  const canEdit = me.rol === 'ADMIN'
  const query = useResource('/users')
  const [editing, setEditing] = useState<Usuario | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Usuario | null>(null)
  const current = editing === 'new' ? null : editing

  const save = useAction({
    run: (body: UserForm, consorcioId) =>
      current
        ? request('PUT', `/users/${current.id}`, { consorcioId, body })
        : request('POST', '/users', { consorcioId, body }),
    success: current ? 'Usuario actualizado' : 'Usuario creado',
    invalidate: ['/users', '/units'],
  })
  const remove = useAction({
    run: (id: number, consorcioId) => request('DELETE', `/users/${id}`, { consorcioId }),
    success: 'Usuario eliminado',
    invalidate: ['/users', '/units'],
  })

  const newButton = canEdit && (
    <Button variant="contained" onClick={() => setEditing('new')}>
      Nuevo usuario
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Las personas que pueden entrar al sistema en este consorcio."
        actions={newButton}
      />
      <DataTable
        label="Usuarios"
        query={query}
        searchLabel="Buscar por nombre o email"
        searchText={(row) => `${fullName(row)} ${row.email}`}
        filter={{ label: 'Rol', options: toOptions(roleLabels), valueOf: (row) => row.rol }}
        defaultSort={0}
        columns={[
          { label: 'Nombre', render: fullName, sortBy: (row) => `${row.apellido} ${row.nombre}` },
          { label: 'Email', render: (row) => row.email, sortBy: (row) => row.email },
          {
            label: 'Rol',
            render: (row) => roleLabels[row.rol],
            sortBy: (row) => roleLabels[row.rol],
          },
        ]}
        {...(canEdit && {
          actions: (row: Usuario) => (
            <>
              <RowIconButton label="Editar" target={fullName(row)} onClick={() => setEditing(row)}>
                <EditIcon fontSize="small" />
              </RowIconButton>
              {row.id !== me.id && (
                <RowIconButton
                  label="Eliminar"
                  target={fullName(row)}
                  onClick={() => setDeleting(row)}
                >
                  <DeleteIcon fontSize="small" />
                </RowIconButton>
              )}
            </>
          ),
        })}
        empty={{
          title: 'No hay usuarios',
          text: 'Cargá a propietarios e inquilinos para asignarlos a sus unidades.',
        }}
      />
      {editing && (
        <FormDialog<UserForm>
          title={current ? 'Editar usuario' : 'Nuevo usuario'}
          schema={current ? editSchema : createSchema}
          fields={[
            { name: 'nombre', label: 'Nombre', half: true },
            { name: 'apellido', label: 'Apellido', half: true },
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'rol', label: 'Rol', options: toOptions(roleLabels), half: true },
            {
              name: 'password',
              label: current ? 'Contraseña nueva' : 'Contraseña',
              type: 'password',
              helper: current ? 'Dejala vacía para no cambiarla' : 'Al menos 8 caracteres',
              half: true,
            },
          ]}
          defaultValues={{
            nombre: current?.nombre ?? '',
            apellido: current?.apellido ?? '',
            email: current?.email ?? '',
            rol: current?.rol ?? '',
            password: '',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Crear usuario'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar a ${fullName(deleting)}?`}
          confirmLabel="Eliminar usuario"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          No va a poder volver a entrar al sistema en ningún consorcio.
        </ConfirmDialog>
      )}
    </>
  )
}
