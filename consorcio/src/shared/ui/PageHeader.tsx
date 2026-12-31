import { useEffect, type ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { env } from '@/shared/config/env'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${title} · ${env.appName}`
  }, [title])

  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 2,
        mb: 3,
      }}
    >
      <Box>
        <Typography variant="h1">{title}</Typography>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: '65ch' }}>
            {description}
          </Typography>
        )}
      </Box>
      {actions}
    </Box>
  )
}
