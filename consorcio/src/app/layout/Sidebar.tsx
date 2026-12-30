import { Box, ButtonBase, Typography } from '@mui/material'
import { NavLink } from 'react-router-dom'
import { useCurrentUser } from '@/app/store'
import { slant } from '@/app/theme/theme'
import { env } from '@/shared/config/env'
import { Logo } from '@/shared/ui/Logo'
import { navigation } from './navigation'

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { rol } = useCurrentUser()
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflowY: 'auto',
        bgcolor: 'primary.main',
        color: '#fff',
      }}
    >
      <Box sx={{ px: 3, pt: 3, pb: 4 }}>
        <Logo variant="mark" sx={{ width: 112 }} />
        <Typography sx={{ mt: 1.5, fontWeight: 600 }}>{env.appName}</Typography>
      </Box>
      <Box
        component="nav"
        aria-label="Principal"
        sx={{ display: 'grid', gap: 0.5, pr: 2, pb: 3, flex: 1, alignContent: 'start' }}
      >
        {navigation
          .filter(({ roles }) => roles.includes(rol))
          .map(({ to, label, Icon }) => (
            <ButtonBase
              key={to}
              component={NavLink}
              to={to}
              end={to === '/'}
              {...(onNavigate && { onClick: onNavigate })}
              sx={{
                justifyContent: 'flex-start',
                gap: 1.5,
                minHeight: 44,
                pl: 3,
                pr: 4,
                fontSize: '0.9375rem',
                fontWeight: 500,
                clipPath: slant(24),
                '&:hover': { bgcolor: 'primary.dark' },
                '&.active': { bgcolor: '#fff', color: 'primary.main', fontWeight: 700 },
                '&.Mui-focusVisible': { outline: '2px solid currentColor', outlineOffset: -5 },
              }}
            >
              <Icon fontSize="small" />
              {label}
            </ButtonBase>
          ))}
      </Box>
      <Logo variant="word" sx={{ width: 112, ml: 3, my: 3, flexShrink: 0 }} />
    </Box>
  )
}
