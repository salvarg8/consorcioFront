import { Box, Typography } from '@mui/material'

/** Importe destacado, en el trazo fino de "SOFT" en el logo. */
export function Figure({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: '1.625rem',
          fontWeight: 300,
          lineHeight: 1.3,
          color: alert ? 'error.main' : 'text.primary',
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}
