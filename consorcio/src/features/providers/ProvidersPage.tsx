import { useState } from 'react'
import { Button } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import { z } from 'zod'
import { useCurrentUser } from '@/app/store'
import { request } from '@/shared/lib/http'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Proveedor } from '@/shared/lib/types'
import { optionalText, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'

const schema = z.object({
  nombre: requiredText('Ingresá el nombre'),
  servicio: optionalText,
  cuit: optionalText.refine(
    (value) => !value || /^\d{2}-?\d{8}-?\d$/.test(value),
    'Tiene que tener 11 dígitos',
  ),
  telefono: optionalText,
  email: optionalText.refine(
    (value) => !value || z.email().safeParse(value).success,
    'Ingresá un email válido',
  ),
})

export function ProvidersPage() {
  const canEdit = useCurrentUser().rol === 'ADMIN'
  const query = useResource('/providers')
  const [editing, setEditing] = useState<Proveedor | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Proveedor | null>(null)
  const current = editing === 'new' ? null : editing

  const save = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      current
        ? request('PUT', `/providers/${current.id}`, { consorcioId, body })
        : request('POST', '/providers', { consorcioId, body }),
    success: current ? 'Proveedor actualizado' : 'Proveedor creado',
    invalidate: ['/providers', '/expenses'],
  })
  const remove = useAction({
    run: (id: number, consorcioId) => request('DELETE', `/providers/${id}`, { consorcioId }),
    success: 'Proveedor eliminado',
    invalidate: ['/providers'],
  })

  return (
    <>
      <PageHeader
        title="Proveedores"
        description="Las empresas y personas que trabajan para el consorcio."
        actions={
          canEdit && (
            <Button variant="contained" onClick={() => setEditing('new')}>
              Nuevo proveedor
            </Button>
          )
        }
      />
      <DataTable
        label="Proveedores"
        query={query}
        searchLabel="Buscar proveedor"
        searchText={(row) => `${row.nombre} ${row.servicio ?? ''} ${row.cuit ?? ''}`}
        defaultSort={0}
        columns={[
          { label: 'Nombre', render: (row) => row.nombre, sortBy: (row) => row.nombre },
          {
            label: 'Servicio',
            render: (row) => row.servicio || 'Sin indicar',
            sortBy: (row) => row.servicio ?? '',
          },
          { label: 'CUIT', render: (row) => row.cuit || 'Sin CUIT' },
          { label: 'Teléfono', render: (row) => row.telefono || 'Sin teléfono' },
          { label: 'Email', render: (row) => row.email || 'Sin email' },
        ]}
        {...(canEdit && {
          actions: (row: Proveedor) => (
            <>
              <RowIconButton label="Editar" target={row.nombre} onClick={() => setEditing(row)}>
                <EditIcon fontSize="small" />
              </RowIconButton>
              <RowIconButton label="Eliminar" target={row.nombre} onClick={() => setDeleting(row)}>
                <DeleteIcon fontSize="small" />
              </RowIconButton>
            </>
          ),
        })}
        empty={{
          title: 'No hay proveedores',
          text: canEdit
            ? 'Cargá a quienes le facturan al consorcio para elegirlos en cada gasto.'
            : 'La administración todavía no cargó proveedores.',
        }}
      />
      {editing && (
        <FormDialog
          title={current ? 'Editar proveedor' : 'Nuevo proveedor'}
          schema={schema}
          fields={[
            { name: 'nombre', label: 'Nombre o razón social' },
            {
              name: 'servicio',
              label: 'Servicio (opcional)',
              helper: 'Por ejemplo, ascensores',
              half: true,
            },
            { name: 'cuit', label: 'CUIT (opcional)', half: true },
            { name: 'telefono', label: 'Teléfono (opcional)', half: true },
            { name: 'email', label: 'Email (opcional)', type: 'email', half: true },
          ]}
          defaultValues={{
            nombre: current?.nombre ?? '',
            servicio: current?.servicio ?? '',
            cuit: current?.cuit ?? '',
            telefono: current?.telefono ?? '',
            email: current?.email ?? '',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Crear proveedor'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar ${deleting.nombre}?`}
          confirmLabel="Eliminar proveedor"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          No vas a poder elegirlo en gastos nuevos. Los que ya cargaste lo conservan.
        </ConfirmDialog>
      )}
    </>
  )
}
