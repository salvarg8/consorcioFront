import type { ReactNode } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom'

const MAX_ROWS = 5

interface SectionProps {
  title: string
  link: { to: string; label: string }
  emptyText: string
  rows: { id: number; title: string; detail: string; side: ReactNode }[]
}

export function Section({ title, link, emptyText, rows }: SectionProps) {
  return (
    <Paper variant="outlined" component="section">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          pl: 2.5,
          pr: 1,
          py: 1.5,
        }}
      >
        <Typography variant="h2">{title}</Typography>
        <Button component={Link} to={link.to} sx={{ flexShrink: 0 }}>
          {link.label}
        </Button>
      </Box>
      {rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ px: 2.5, pb: 3 }}>
          {emptyText}
        </Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {rows.slice(0, MAX_ROWS).map((row) => (
            <Box
              component="li"
              key={row.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                minHeight: 64,
                px: 2.5,
                py: 1,
                borderTop: 1,
                borderColor: 'divider',
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h3" component="p">
                  {row.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {row.detail}
                </Typography>
              </Box>
              <Box sx={{ flexShrink: 0 }}>{row.side}</Box>
            </Box>
          ))}
          {rows.length > MAX_ROWS && (
            <Typography
              component="li"
              variant="body2"
              color="text.secondary"
              sx={{ px: 2.5, py: 1.5, borderTop: 1, borderColor: 'divider' }}
            >
              Y {rows.length - MAX_ROWS} más
            </Typography>
          )}
        </Box>
      )}
    </Paper>
  )
}
