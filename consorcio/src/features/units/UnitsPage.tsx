import { useState } from 'react'
import { Alert, Button } from '@mui/material'
import AccountIcon from '@mui/icons-material/ReceiptLongOutlined'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import PersonIcon from '@mui/icons-material/PersonAddAltOutlined'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useCurrentUser } from '@/app/store'
import { formatPercent, fullName } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Unidad } from '@/shared/lib/types'
import { optionalText, requiredNumber, requiredText } from '@/shared/lib/validation'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { FormDialog } from '@/shared/ui/FormDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RowIconButton } from '@/shared/ui/RowIconButton'
import { AssignPeopleDialog } from './AssignPeopleDialog'
import { coefficientsMatch, sumCoefficients } from './coefficients'

const schema = z.object({
  identificador: requiredText('Ingresá el identificador'),
  piso: requiredNumber('Ingresá el piso').pipe(z.int('El piso es un número entero')),
  coeficiente: requiredNumber('Ingresá el coeficiente').pipe(
    z
      .number()
      .min(0.00000001, 'Tiene que ser mayor a 0')
      .max(1, 'No puede ser mayor a 1. Para 2,5 % ingresá 0,025'),
  ),
  descripcion: optionalText,
})
type UnitForm = z.infer<typeof schema>

export function UnitsPage() {
  const canEdit = useCurrentUser().rol === 'ADMIN'
  const navigate = useNavigate()
  const query = useResource('/units')
  const [editing, setEditing] = useState<Unidad | 'new' | null>(null)
  const [assigning, setAssigning] = useState<Unidad | null>(null)
  const [deleting, setDeleting] = useState<Unidad | null>(null)
  const current = editing === 'new' ? null : editing

  const save = useAction({
    run: (body: UnitForm, consorcioId) =>
      current
        ? request('PUT', `/units/${current.id}`, { consorcioId, body })
        : request('POST', '/units', { consorcioId, body }),
    success: current ? 'Unidad actualizada' : 'Unidad creada',
    invalidate: ['/units'],
  })
  const remove = useAction({
    run: (id: number, consorcioId) => request('DELETE', `/units/${id}`, { consorcioId }),
    success: 'Unidad eliminada',
    invalidate: ['/units'],
  })

  const newButton = canEdit && (
    <Button variant="contained" onClick={() => setEditing('new')}>
      Nueva unidad
    </Button>
  )
  const units = query.data ?? []

  return (
    <>
      <PageHeader
        title="Unidades"
        description="El coeficiente define qué parte de los gastos comunes paga cada unidad."
        actions={newButton}
      />
      {units.length > 0 && !coefficientsMatch(units) && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Los coeficientes suman {formatPercent(sumCoefficients(units))}. Para generar una
          liquidación tienen que sumar 100 %.
        </Alert>
      )}
      <DataTable
        label="Unidades"
        query={query}
        searchLabel="Buscar unidad o persona"
        searchText={(row) =>
          [
            row.identificador,
            row.descripcion,
            row.propietario && fullName(row.propietario),
            row.inquilino && fullName(row.inquilino),
          ].join(' ')
        }
        defaultSort={0}
        columns={[
          {
            label: 'Unidad',
            render: (row) => row.identificador,
            sortBy: (row) => row.identificador,
          },
          { label: 'Piso', render: (row) => row.piso, sortBy: (row) => row.piso, numeric: true },
          {
            label: 'Coeficiente',
            render: (row) => formatPercent(row.coeficiente),
            sortBy: (row) => row.coeficiente,
            numeric: true,
          },
          {
            label: 'Propietario',
            render: (row) => (row.propietario ? fullName(row.propietario) : 'Sin asignar'),
          },
          {
            label: 'Inquilino',
            render: (row) => (row.inquilino ? fullName(row.inquilino) : 'Sin inquilino'),
          },
        ]}
        actions={(row) => (
          <>
            <RowIconButton
              label="Cuenta corriente"
              target={row.identificador}
              onClick={() => void navigate(`/unidades/${row.id}/cuenta`)}
            >
              <AccountIcon fontSize="small" />
            </RowIconButton>
            {canEdit && (
              <>
                <RowIconButton
                  label="Asignar personas"
                  target={row.identificador}
                  onClick={() => setAssigning(row)}
                >
                  <PersonIcon fontSize="small" />
                </RowIconButton>
                <RowIconButton
                  label="Editar"
                  target={row.identificador}
                  onClick={() => setEditing(row)}
                >
                  <EditIcon fontSize="small" />
                </RowIconButton>
                <RowIconButton
                  label="Eliminar"
                  target={row.identificador}
                  onClick={() => setDeleting(row)}
                >
                  <DeleteIcon fontSize="small" />
                </RowIconButton>
              </>
            )}
          </>
        )}
        empty={{
          title: 'No hay unidades',
          text: 'Cargá los departamentos y locales del edificio con su coeficiente.',
        }}
      />
      {editing && (
        <FormDialog
          title={current ? `Editar unidad ${current.identificador}` : 'Nueva unidad'}
          schema={schema}
          fields={[
            {
              name: 'identificador',
              label: 'Identificador',
              helper: 'Por ejemplo, 3B o Local 1',
              half: true,
            },
            {
              name: 'piso',
              label: 'Piso',
              type: 'number',
              helper: 'Planta baja es 0',
              half: true,
            },
            {
              name: 'coeficiente',
              label: 'Coeficiente',
              type: 'number',
              helper: 'Entre 0 y 1. Para 2,5 % ingresá 0,025',
            },
            { name: 'descripcion', label: 'Descripción (opcional)', type: 'multiline' },
          ]}
          defaultValues={{
            identificador: current?.identificador ?? '',
            piso: String(current?.piso ?? ''),
            coeficiente: String(current?.coeficiente ?? ''),
            descripcion: current?.descripcion ?? '',
          }}
          submitLabel={current ? 'Guardar cambios' : 'Crear unidad'}
          onSubmit={save.mutateAsync}
          onClose={() => setEditing(null)}
        />
      )}
      {assigning && <AssignPeopleDialog unit={assigning} onClose={() => setAssigning(null)} />}
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar la unidad ${deleting.identificador}?`}
          confirmLabel="Eliminar unidad"
          destructive
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          Deja de participar de las próximas liquidaciones y vas a tener que repartir su coeficiente
          entre las demás.
        </ConfirmDialog>
      )}
    </>
  )
}
