import { z } from 'zod'
import { fullName } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Rol, Unidad, Usuario } from '@/shared/lib/types'
import { FormDialog } from '@/shared/ui/FormDialog'

const schema = z.object({ propietario: z.string(), inquilino: z.string() })

function peopleOptions(users: Usuario[], rol: Rol, assigned: Usuario | null) {
  const people = users.filter((user) => user.rol === rol && user.id !== assigned?.id)
  // Quien ya está asignado tiene que figurar aunque haya cambiado de rol.
  return (assigned ? [assigned, ...people] : people).map((user) => ({
    value: user.id,
    label: `${fullName(user)} (${user.email})`,
  }))
}

export function AssignPeopleDialog({ unit, onClose }: { unit: Unidad; onClose: () => void }) {
  const { data: users } = useResource('/users')
  const assign = useAction({
    run: async (form: z.infer<typeof schema>, consorcioId) => {
      const changes = [
        ['assign-owner', form.propietario, unit.propietario],
        ['assign-tenant', form.inquilino, unit.inquilino],
      ] as const
      for (const [action, userId, assigned] of changes) {
        if (userId && userId !== String(assigned?.id)) {
          await request('PATCH', `/units/${unit.id}/${action}/${userId}`, { consorcioId })
        }
      }
    },
    success: 'Personas asignadas',
    invalidate: ['/units'],
  })

  if (!users) return null
  const owners = peopleOptions(users, 'PROPIETARIO', unit.propietario)
  const tenants = peopleOptions(users, 'INQUILINO', unit.inquilino)

  return (
    <FormDialog
      title={`Asignar personas a ${unit.identificador}`}
      description="Aparecen los usuarios de este consorcio con rol Propietario o Inquilino."
      schema={schema}
      fields={[
        {
          name: 'propietario',
          label: 'Propietario',
          options: owners,
          ...(owners.length === 0 && { helper: 'Todavía no hay usuarios con rol Propietario' }),
        },
        {
          name: 'inquilino',
          label: 'Inquilino',
          options: tenants,
          ...(tenants.length === 0 && { helper: 'Todavía no hay usuarios con rol Inquilino' }),
        },
      ]}
      defaultValues={{
        propietario: String(unit.propietario?.id ?? ''),
        inquilino: String(unit.inquilino?.id ?? ''),
      }}
      submitLabel="Guardar"
      onSubmit={assign.mutateAsync}
      onClose={onClose}
    />
  )
}
