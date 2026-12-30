import { Box, Typography } from '@mui/material'

// El círculo partido del logo: un arco superior y otro inferior, con el dato cruzando el medio.
const RADIUS = 88
const ARCS = [
  { from: 218, to: 322 },
  { from: 38, to: 142 },
]
const ARC_LENGTH = ((ARCS[0]!.to - ARCS[0]!.from) / 360) * 2 * Math.PI * RADIUS

const point = (degrees: number) => {
  const radians = (degrees * Math.PI) / 180
  return `${100 + RADIUS * Math.cos(radians)} ${100 + RADIUS * Math.sin(radians)}`
}

/** Proporción cobrada (0 a 1): llena primero el arco de arriba y después el de abajo. */
export function CollectionRing({ ratio }: { ratio: number }) {
  const percent = Math.floor(ratio * 100)
  return (
    <Box
      role="img"
      aria-label={`${percent} % cobrado`}
      sx={{ position: 'relative', width: 200, height: 200, flexShrink: 0 }}
    >
      <Box component="svg" viewBox="0 0 200 200" sx={{ display: 'block', fill: 'none' }}>
        {ARCS.map(({ from, to }, index) => {
          const filled = Math.min(1, Math.max(0, ratio * ARCS.length - index))
          const path = `M ${point(from)} A ${RADIUS} ${RADIUS} 0 0 1 ${point(to)}`
          return (
            <Box component="g" key={from} sx={{ strokeWidth: 12 }}>
              <Box component="path" d={path} sx={{ stroke: (t) => t.palette.primary.light }} />
              {filled > 0 && (
                <Box
                  component="path"
                  d={path}
                  strokeDasharray={`${filled * ARC_LENGTH} ${ARC_LENGTH * 2}`}
                  sx={{ stroke: (t) => t.palette.primary.main }}
                />
              )}
            </Box>
          )
        })}
      </Box>
      <Box
        sx={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center' }}
        aria-hidden
      >
        <Typography
          sx={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1, color: 'primary.main' }}
        >
          {percent}
          <Box component="span" sx={{ fontWeight: 300 }}>
            %
          </Box>
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          cobrado
        </Typography>
      </Box>
    </Box>
  )
}
