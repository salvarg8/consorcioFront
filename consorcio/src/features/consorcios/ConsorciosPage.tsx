import { useState } from 'react'
import { Button } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { request } from '@/shared/lib/http'
import { useAction } from '@/shared/lib/resources'
import type { Consorcio } from '@/shared/lib/types'
import { requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'

const schema = z.object({
  nombre: requiredText('Ingresá el nombre'),
  direccion: requiredText('Ingresá la dirección'),
  ciudad: requiredText('Ingresá la ciudad'),
  cuit: requiredText('Ingresá el CUIT').regex(
    /^\d{2}-?\d{8}-?\d$/,
    'El CUIT tiene 11 números, por ejemplo 30-12345678-9',
  ),
})
type ConsorcioForm = z.infer<typeof schema>

export function ConsorciosPage() {
  const { administracionId } = useActiveConsorcio()
  const query = useQuery({
    queryKey: ['consorcios'],
    queryFn: ({ signal }) => request<Consorcio[]>('GET', '/consorcios', { signal }),
  })
  const [editing, setEditing] = useState<Consorcio | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Consorcio | null>(null)
  const current = editing === 'new' ? null : editing

  const save = useAction({
    run: (form: ConsorcioForm) =>
      current
        ? request('PUT', `/consorcios/${current.id}`, { body: form })
        : request('POST', '/consorcios', { body: { ...form, administracionId } }),
    success: current ? 'Consorcio actualizado' : 'Consorcio creado',
    invalidate: ['consorcios'],
  })
  const remove = useAction({
    run: (id: number) => request('DELETE', `/consorcios/${id}`),
    success: 'Consorcio eliminado',
    invalidate: ['consorcios'],
  })

  return (
    <>
      <PageHeader
        title="Consorcios"
        description="Los edificios que lleva tu administración."
        actions={
          <Button variant="contained" onClick={() => setEditing('new')}>
            Nuevo consorcio
          </Button>
        }
      />
      <DataTable
        label="Consorcios"
        query={query}
        searchLabel="Buscar consorcio"
        searchText={(row) => [row.nombre, row.direccion, row.ciudad, row.cuit].join(' ')}
        defaultSort={0}
        columns={[
          { label: 'Nombre', render: (row) => row.nombre, sortBy: (row) => row.nombre },
          { label: 'Dirección', render: (row) => row.direccion || 'Sin dirección' },
          {
            label: 'Ciudad',
            render: (row) => row.ciudad || 'Sin ciudad',
            sortBy: (row) => row.ciudad ?? '',
          },
          { label: 'CUIT', render: (row) => row.cuit || 'Sin CUIT' },
        ]}
        actions={(row) => (
          <>
            <RowIconButton label="Editar" target={row.nombre} onClick={() => setEditing(row)}>
              <EditIcon fontSize="small" />
            </RowIconButton>
            <RowIconButton label="Eliminar" target={row.nombre} onClick={() => setDeleting(row)}>
              <DeleteIcon fontSize="small" />
            </RowIconButton>
          </>
        )}
        empty={{ title: 'No hay consorcios', text: 'Creá el primero para empezar a trabajar.' }}
      />
      {editing && (
        <FormDialog
          title={current ? 'Editar consorcio' : 'Nuevo consorcio'}
          schema={schema}
          fields={[
            { name: 'nombre', label: 'Nombre' },
            { name: 'direccion', label: 'Dirección' },
            { name: 'ciudad', label: 'Ciudad', half: true },
            { name: 'cuit', label: 'CUIT', half: true },
          ]}
          defaultValues={{
            nombre: current?.nombre ?? '',
            direccion: current?.direccion ?? '',
            ciudad: current?.ciudad ?? '',
            cuit: current?.cuit ?? '',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Crear consorcio'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar ${deleting.nombre}?`}
          confirmLabel="Eliminar consorcio"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          Dejás de ver el consorcio y todo lo que tiene cargado: unidades, pagos, reservas e
          infracciones.
        </ConfirmDialog>
      )}
    </>
  )
}
