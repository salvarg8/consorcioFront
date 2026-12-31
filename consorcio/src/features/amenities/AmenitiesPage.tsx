import { useState } from 'react'
import { Button } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import { z } from 'zod'
import { useCurrentUser } from '@/app/store'
import { formatMoney } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Amenity } from '@/shared/lib/types'
import {
  optionalInteger,
  optionalText,
  requiredNumber,
  requiredText,
} from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { describeRules } from './rules'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'

const schema = z
  .object({
    nombre: requiredText('Ingresá el nombre'),
    capacidadMaxima: requiredNumber('Ingresá la capacidad').pipe(
      z.int('Ingresá un número entero').positive('Tiene que ser mayor a 0'),
    ),
    costo: requiredNumber('Ingresá el costo').pipe(z.number().nonnegative('No puede ser negativo')),
    descripcion: optionalText,
    horaApertura: optionalText,
    horaCierre: optionalText,
    anticipacionMaximaDias: optionalInteger,
    maxReservasMesPorUnidad: optionalInteger,
    bloqueaMorosos: z.string().transform((value) => value === 'si'),
  })
  .refine(
    ({ horaApertura, horaCierre }) => !horaApertura || !horaCierre || horaCierre > horaApertura,
    { path: ['horaCierre'], message: 'Tiene que ser posterior a la apertura' },
  )
type AmenityForm = z.infer<typeof schema>

export function AmenitiesPage() {
  const canEdit = useCurrentUser().rol === 'ADMIN'
  const query = useResource('/amenities')
  const [editing, setEditing] = useState<Amenity | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Amenity | null>(null)
  const current = editing === 'new' ? null : editing

  const save = useAction({
    run: (form: AmenityForm, consorcioId) => {
      const body = { ...form, consorcioId }
      return current
        ? request('PUT', `/amenities/${current.id}`, { consorcioId, body })
        : request('POST', '/amenities', { consorcioId, body })
    },
    success: current ? 'Amenity actualizado' : 'Amenity creado',
    invalidate: ['/amenities', '/reservations'],
  })
  const remove = useAction({
    run: (id: number, consorcioId) => request('DELETE', `/amenities/${id}`, { consorcioId }),
    success: 'Amenity eliminado',
    invalidate: ['/amenities'],
  })

  const newButton = canEdit && (
    <Button variant="contained" onClick={() => setEditing('new')}>
      Nuevo amenity
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Amenities"
        description="Los espacios comunes que se pueden reservar y cuánto cuesta cada uso."
        actions={newButton}
      />
      <DataTable
        label="Amenities"
        query={query}
        searchLabel="Buscar amenity"
        searchText={(row) => `${row.nombre} ${row.descripcion ?? ''}`}
        defaultSort={0}
        columns={[
          { label: 'Nombre', render: (row) => row.nombre, sortBy: (row) => row.nombre },
          { label: 'Descripción', render: (row) => row.descripcion || 'Sin descripción' },
          { label: 'Reglas de reserva', render: (row) => describeRules(row) },
          {
            label: 'Capacidad',
            render: (row) => `${row.capacidadMaxima} personas`,
            sortBy: (row) => row.capacidadMaxima,
            numeric: true,
          },
          {
            label: 'Costo por reserva',
            render: (row) => (row.costo > 0 ? formatMoney(row.costo) : 'Sin cargo'),
            sortBy: (row) => row.costo,
            numeric: true,
          },
        ]}
        {...(canEdit && {
          actions: (row: Amenity) => (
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
          title: 'No hay amenities',
          text: canEdit
            ? 'Cargá el SUM, la parrilla o la pileta para empezar a tomar reservas.'
            : 'La administración todavía no cargó espacios comunes.',
        }}
      />
      {editing && (
        <FormDialog
          title={current ? 'Editar amenity' : 'Nuevo amenity'}
          schema={schema}
          fields={[
            { name: 'nombre', label: 'Nombre' },
            {
              name: 'capacidadMaxima',
              label: 'Capacidad (personas)',
              type: 'number',
              half: true,
            },
            {
              name: 'costo',
              label: 'Costo por reserva ($)',
              type: 'number',
              helper: '0 si es sin cargo',
              half: true,
            },
            { name: 'descripcion', label: 'Descripción (opcional)', type: 'multiline' },
            {
              name: 'horaApertura',
              label: 'Abre a las (opcional)',
              type: 'time',
              half: true,
            },
            { name: 'horaCierre', label: 'Cierra a las (opcional)', type: 'time', half: true },
            {
              name: 'anticipacionMaximaDias',
              label: 'Anticipación máxima (días)',
              type: 'number',
              helper: 'Vacío: sin límite',
              half: true,
            },
            {
              name: 'maxReservasMesPorUnidad',
              label: 'Reservas por mes y unidad',
              type: 'number',
              helper: 'Vacío: sin límite',
              half: true,
            },
            {
              name: 'bloqueaMorosos',
              label: 'Unidades con deuda vencida',
              options: [
                { value: 'no', label: 'Pueden reservar' },
                { value: 'si', label: 'No pueden reservar' },
              ],
            },
          ]}
          defaultValues={{
            nombre: current?.nombre ?? '',
            capacidadMaxima: String(current?.capacidadMaxima ?? ''),
            costo: String(current?.costo ?? ''),
            descripcion: current?.descripcion ?? '',
            horaApertura: current?.horaApertura?.slice(0, 5) ?? '',
            horaCierre: current?.horaCierre?.slice(0, 5) ?? '',
            anticipacionMaximaDias: String(current?.anticipacionMaximaDias ?? ''),
            maxReservasMesPorUnidad: String(current?.maxReservasMesPorUnidad ?? ''),
            bloqueaMorosos: current?.bloqueaMorosos ? 'si' : 'no',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Crear amenity'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar ${deleting.nombre}?`}
          confirmLabel="Eliminar amenity"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          Nadie va a poder reservarlo. Antes, revisá si tiene reservas próximas.
        </ConfirmDialog>
      )}
    </>
  )
}
