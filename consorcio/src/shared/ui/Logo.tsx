import { Box, type SxProps } from '@mui/material'
import { markPath, markViewBox, wordPath, wordViewBox } from './logoPaths'

interface LogoProps {
  /** "mark" es el isotipo; "word", el nombre SRG SOFT. */
  variant: 'mark' | 'word'
  decorative?: boolean
  sx?: SxProps
}

export function Logo({ variant, decorative = false, sx = {} }: LogoProps) {
  return (
    <Box
      component="svg"
      viewBox={variant === 'mark' ? markViewBox : wordViewBox}
      sx={{ display: 'block', fill: 'currentColor', ...(sx as object) }}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'SRG Soft' })}
    >
      <path fillRule="evenodd" d={variant === 'mark' ? markPath : wordPath} />
    </Box>
  )
}
