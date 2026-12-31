import { Box, IconButton, Typography } from '@mui/material'
import NextIcon from '@mui/icons-material/ChevronRight'
import PreviousIcon from '@mui/icons-material/ChevronLeft'
import { formatPeriod, shiftPeriod } from '@/shared/lib/format'

interface PeriodPickerProps {
  period: string
  onChange: (period: string) => void
}

export function PeriodPicker({ period, onChange }: PeriodPickerProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <IconButton aria-label="Mes anterior" onClick={() => onChange(shiftPeriod(period, -1))}>
        <PreviousIcon />
      </IconButton>
      <Typography
        variant="h2"
        component="p"
        aria-live="polite"
        sx={{ minWidth: 176, textAlign: 'center' }}
      >
        {formatPeriod(period)}
      </Typography>
      <IconButton aria-label="Mes siguiente" onClick={() => onChange(shiftPeriod(period, 1))}>
        <NextIcon />
      </IconButton>
    </Box>
  )
}
