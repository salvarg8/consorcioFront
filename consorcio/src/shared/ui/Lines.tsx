import { Box } from '@mui/material'

/** Datos secundarios de una celda, uno por renglón. */
export function Lines({ lines }: { lines: string[] }) {
  return lines.map((line) => (
    <Box
      key={line}
      component="span"
      sx={{ display: 'block', fontSize: '0.75rem', color: 'text.secondary' }}
    >
      {line}
    </Box>
  ))
}
