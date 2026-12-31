import { Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/shared/ui/Feedback'

export function NotFoundPage() {
  return (
    <EmptyState
      title="Esta página no existe"
      action={
        <Button component={Link} to="/" variant="contained">
          Ir al inicio
        </Button>
      }
    >
      Revisá la dirección o volvé al inicio.
    </EmptyState>
  )
}
