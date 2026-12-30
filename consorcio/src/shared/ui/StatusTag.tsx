import { Box } from '@mui/material'

type Tone = 'primary' | 'success' | 'warning' | 'error' | 'neutral'

const STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDIENTE: { label: 'Pendiente', tone: 'warning' },
  PAGADO: { label: 'Pagado', tone: 'success' },
  PAGADA: { label: 'Pagada', tone: 'success' },
  VENCIDO: { label: 'Vencido', tone: 'error' },
  CONFIRMADA: { label: 'Confirmada', tone: 'success' },
  CANCELADA: { label: 'Cancelada', tone: 'neutral' },
  ANULADO: { label: 'Anulado', tone: 'error' },
  VIGENTE: { label: 'Vigente', tone: 'success' },
  ANULADA: { label: 'Anulada', tone: 'neutral' },
  BORRADOR: { label: 'Borrador', tone: 'warning' },
  PUBLICADA: { label: 'Publicada', tone: 'success' },
}

export function StatusTag({ status }: { status: string }) {
  const { label, tone } = STATUS[status] ?? { label: status, tone: 'neutral' as const }
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 1,
        py: 0.25,
        borderRadius: 0.5,
        fontSize: '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: tone === 'neutral' ? 'text.secondary' : `${tone}.main`,
        bgcolor: tone === 'neutral' ? 'background.default' : `${tone}.light`,
      }}
    >
      {label}
    </Box>
  )
}
