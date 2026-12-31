import type { ReactNode } from 'react'
import { IconButton, Tooltip } from '@mui/material'

interface RowIconButtonProps {
  label: string
  /** Sobre qué registro actúa, para lectores de pantalla. */
  target: string
  onClick: () => void
  children: ReactNode
}

export function RowIconButton({ label, target, onClick, children }: RowIconButtonProps) {
  return (
    <Tooltip title={label}>
      <IconButton aria-label={`${label}: ${target}`} onClick={onClick}>
        {children}
      </IconButton>
    </Tooltip>
  )
}
