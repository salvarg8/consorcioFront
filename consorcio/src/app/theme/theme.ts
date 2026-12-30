import { createTheme } from '@mui/material/styles'
import { esES } from '@mui/material/locale'

/** Azul del logo de SRG Soft. */
export const brandBlue = '#035dca'

/** Corte en diagonal de los remates de la S y la G del logo. */
export const slant = (size: number) => `polygon(0 0, 100% 0, calc(100% - ${size}px) 100%, 0 100%)`

export const theme = createTheme(
  {
    palette: {
      primary: { main: brandBlue, dark: '#02459a', light: '#e4eefb' },
      info: { main: brandBlue },
      success: { main: '#0b7350', light: '#e0f3eb' },
      warning: { main: '#8f5200', light: '#fdf0da' },
      error: { main: '#b8292f', light: '#fce8e8' },
      text: { primary: '#0a2344', secondary: '#4a6080' },
      divider: '#d5e0ef',
      background: { default: '#f5f8fd', paper: '#ffffff' },
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily: "'Montserrat Variable', Montserrat, Arial, sans-serif",
      h1: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.01em' },
      h2: { fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.35 },
      h3: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.4 },
      body1: { fontSize: '0.9375rem' },
      body2: { fontSize: '0.875rem' },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              transitionDuration: '0.01ms !important',
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { minHeight: 40 },
          contained: {
            borderRadius: 0,
            paddingLeft: 20,
            paddingRight: 30,
            clipPath: slant(14),
            // El recorte tapa un contorno exterior: el foco se dibuja por dentro.
            '&.Mui-focusVisible': { outline: '2px solid #fff', outlineOffset: -5 },
          },
        },
      },
      MuiPaper: { defaultProps: { elevation: 0 } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 8 } } },
      MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.25rem', fontWeight: 700 } } },
      MuiTextField: { defaultProps: { fullWidth: true, size: 'small' } },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme: t }) => ({ borderColor: t.palette.divider }),
          head: ({ theme: t }) => ({
            fontWeight: 600,
            fontSize: '0.8125rem',
            color: t.palette.text.secondary,
          }),
        },
      },
      MuiTooltip: { defaultProps: { arrow: true } },
    },
  },
  esES,
)
