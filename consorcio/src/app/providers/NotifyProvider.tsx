import { useCallback, useState, type ReactNode } from 'react'
import { Alert, Snackbar } from '@mui/material'
import { NotifyContext, type Notify, type Severity } from '@/shared/ui/notify'

export function NotifyProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<{ message: string; severity: Severity; key: number }>({
    message: '',
    severity: 'success',
    key: 0,
  })

  const notify = useCallback<Notify>((message, severity = 'success') => {
    setNotice((previous) => ({ message, severity, key: previous.key + 1 }))
    setOpen(true)
  }, [])

  const close = () => setOpen(false)

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <Snackbar
        sx={{ displayPrint: 'none' }}
        key={notice.key}
        open={open}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== 'clickaway' && close()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={notice.severity} variant="filled" onClose={close}>
          {notice.message}
        </Alert>
      </Snackbar>
    </NotifyContext.Provider>
  )
}
