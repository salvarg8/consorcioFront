import { Box, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { describeRules } from '@/features/amenities/rules'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatMoney, formatTime, today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { unitOptions } from '@/shared/lib/options'
import { useAction, useResource } from '@/shared/lib/resources'
import type { Amenity, HorarioOcupado, Unidad } from '@/shared/lib/types'
import { optionalText, requiredId, requiredText } from '@/shared/lib/validation'
import { FormDialog } from '@/shared/ui/FormDialog'

const schema = z
  .object({
    amenityId: requiredId('Elegí un amenity'),
    unidadFuncionalId: requiredId('Elegí una unidad'),
    fecha: requiredText('Elegí la fecha').refine(
      (value) => value >= today(),
      'La fecha no puede ser anterior a hoy',
    ),
    horaInicio: requiredText('Ingresá la hora'),
    horaFin: requiredText('Ingresá la hora'),
    observaciones: optionalText,
  })
  .refine((form) => form.horaFin > form.horaInicio, {
    path: ['horaFin'],
    message: 'Tiene que ser posterior al inicio',
  })

interface ReservationDialogProps {
  /** Unidades para las que se puede reservar. */
  units: Unidad[] | undefined
  onClose: () => void
}

export function ReservationDialog({ units, onClose }: ReservationDialogProps) {
  const amenities = useResource('/amenities')
  const create = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      request('POST', '/reservations', { consorcioId, body }),
    success: 'Reserva creada. Falta confirmarla.',
    invalidate: ['/reservations', '/me/reservations', 'availability'],
  })
  if (!units || !amenities.data) return null

  const options = unitOptions(units)
  return (
    <FormDialog
      title="Nueva reserva"
      schema={schema}
      fields={[
        {
          name: 'amenityId',
          label: 'Amenity',
          options: amenities.data.map(({ id, nombre, costo }) => ({
            value: id,
            label: `${nombre} (${costo > 0 ? formatMoney(costo) : 'sin cargo'})`,
          })),
          ...(amenities.data.length === 0 && { helper: 'Todavía no hay amenities cargados' }),
        },
        {
          name: 'unidadFuncionalId',
          label: 'Unidad',
          options,
          half: true,
          ...(options.length === 0 && { helper: 'Todavía no hay unidades cargadas' }),
        },
        { name: 'fecha', label: 'Fecha', type: 'date', min: today(), half: true },
        { name: 'horaInicio', label: 'Desde', type: 'time', half: true },
        { name: 'horaFin', label: 'Hasta', type: 'time', half: true },
        { name: 'observaciones', label: 'Observaciones (opcional)', type: 'multiline' },
      ]}
      defaultValues={{
        amenityId: '',
        // Con una sola unidad posible no hay nada que elegir.
        unidadFuncionalId: options.length === 1 ? String(options[0]?.value) : '',
        fecha: '',
        horaInicio: '',
        horaFin: '',
        observaciones: '',
      }}
      submitLabel="Crear reserva"
      onSubmit={create.mutateAsync}
      onClose={onClose}
    >
      {({ amenityId, fecha }) => {
        const amenity = amenities.data.find(({ id }) => String(id) === amenityId)
        return amenity && <Availability amenity={amenity} date={fecha ?? ''} />
      }}
    </FormDialog>
  )
}

function Availability({ amenity, date }: { amenity: Amenity; date: string }) {
  const { id: consorcioId } = useActiveConsorcio()
  const { data: busy, isError } = useQuery({
    queryKey: ['availability', consorcioId, amenity.id, date],
    queryFn: ({ signal }) =>
      request<HorarioOcupado[]>('GET', `/amenities/${amenity.id}/availability`, {
        consorcioId,
        params: { desde: date, hasta: date },
        signal,
      }),
    enabled: date !== '',
  })

  let schedule = 'Elegí la fecha para ver los horarios ocupados.'
  if (isError) schedule = 'No se pudieron consultar los horarios ocupados.'
  else if (busy?.length === 0) schedule = 'Ese día está libre.'
  else if (busy) {
    const slots = busy.map((slot) => `${formatTime(slot.horaInicio)} a ${formatTime(slot.horaFin)}`)
    schedule = `Ocupado ese día: ${slots.join(', ')}.`
  } else if (date) schedule = 'Consultando horarios.'

  return (
    <Box aria-live="polite" sx={{ mt: 2.5, p: 2, bgcolor: 'primary.light', borderRadius: 1 }}>
      <Typography sx={{ fontWeight: 600 }}>{schedule}</Typography>
      <Typography variant="body2" sx={{ mt: 0.5 }}>
        {amenity.nombre}: {describeRules(amenity).toLowerCase()}.
      </Typography>
    </Box>
  )
}
