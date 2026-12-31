import { Alert } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { formatMoney, today } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { medioPagoLabels, toOptions } from '@/shared/lib/labels'
import { unitOptions } from '@/shared/lib/options'
import { ACCOUNT_KEYS, useAction, useResource } from '@/shared/lib/resources'
import type { Cobro } from '@/shared/lib/types'
import { optionalText, requiredId, requiredNumber, requiredText } from '@/shared/lib/validation'
import { FormDialog } from '@/shared/ui/FormDialog'

const schema = z.object({
  unidadFuncionalId: requiredId('Elegí una unidad'),
  monto: requiredNumber('Ingresá el monto').pipe(z.number().positive('Tiene que ser mayor a 0')),
  fecha: requiredText('Elegí la fecha').refine(
    (value) => value <= today(),
    'La fecha no puede ser futura',
  ),
  medio: requiredText('Elegí el medio de pago'),
  observaciones: optionalText,
})

interface RegisterPaymentDialogProps {
  unit?: { id: number; identificador: string }
  /** Lo que debe hoy la unidad elegida: se propone como monto. */
  balance?: number
  onClose: () => void
}

/** Registra un pago de una unidad y muestra el recibo. */
export function RegisterPaymentDialog({ unit, balance = 0, onClose }: RegisterPaymentDialogProps) {
  const navigate = useNavigate()
  const units = useResource('/units')
  const save = useAction({
    run: (body: z.infer<typeof schema>, consorcioId) =>
      request<Cobro>('POST', '/collections', { consorcioId, body }),
    success: 'Pago registrado',
    invalidate: ACCOUNT_KEYS,
  })

  return (
    <FormDialog
      title={unit ? `Registrar pago de la unidad ${unit.identificador}` : 'Registrar pago'}
      schema={schema}
      fields={[
        ...(unit
          ? []
          : [{ name: 'unidadFuncionalId', label: 'Unidad', options: unitOptions(units.data) }]),
        { name: 'monto', label: 'Monto ($)', type: 'number', half: true },
        { name: 'fecha', label: 'Fecha del pago', type: 'date', max: today(), half: true },
        { name: 'medio', label: 'Medio de pago', options: toOptions(medioPagoLabels) },
        { name: 'observaciones', label: 'Observaciones (opcional)', type: 'multiline' },
      ]}
      defaultValues={{
        unidadFuncionalId: String(unit?.id ?? ''),
        monto: balance > 0 ? balance.toFixed(2) : '',
        fecha: today(),
        medio: 'TRANSFERENCIA',
        observaciones: '',
      }}
      submitLabel="Registrar pago"
      onSubmit={async (form) => {
        const { id } = await save.mutateAsync(form)
        void navigate(`/recibos/${id}`)
      }}
      onClose={onClose}
    >
      {() => (
        <Alert severity="info" sx={{ mt: 2 }}>
          {unit && balance > 0 && `Hoy debe ${formatMoney(balance)} con intereses. `}
          Se cancela primero la deuda más vieja. Si paga de más, queda a favor para la próxima
          expensa. Si te equivocás, la administración puede anular el recibo.
        </Alert>
      )}
    </FormDialog>
  )
}
