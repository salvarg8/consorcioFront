import { Button } from '@mui/material'
import { EmptyState } from '@/shared/ui/Feedback'

export function ErrorPage() {
  return (
    <EmptyState
      title="No se pudo mostrar esta página"
      action={
        <Button variant="contained" onClick={() => window.location.reload()}>
          Recargar
        </Button>
      }
    >
      Ocurrió un error inesperado. Recargá para volver a intentarlo.
    </EmptyState>
  )
}
