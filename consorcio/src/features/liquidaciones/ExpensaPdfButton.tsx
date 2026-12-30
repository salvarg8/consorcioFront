import { useState } from 'react'
import { Button } from '@mui/material'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { download } from '@/shared/lib/http'
import { useNotify } from '@/shared/ui/notify'

interface ExpensaPdfButtonProps {
  /** Id del detalle de la unidad en la liquidación. */
  id: number
  period: string
  unit: string
}

export function ExpensaPdfButton({ id, period, unit }: ExpensaPdfButtonProps) {
  const { id: consorcioId } = useActiveConsorcio()
  const notify = useNotify()
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    try {
      await download(
        `/liquidaciones/unidades/${id}/pdf`,
        consorcioId,
        `expensas-${period}-${unit}.pdf`,
      )
    } catch {
      notify('No se pudo descargar el PDF. Probá de nuevo.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      loading={loading}
      onClick={() => void handleClick()}
      aria-label={`Descargar PDF: ${period}, unidad ${unit}`}
    >
      PDF
    </Button>
  )
}
