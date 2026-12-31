import type { ReactNode } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { getErrorMessage } from '@/shared/lib/http'

interface ConfirmDialogProps {
  title: string
  children: ReactNode
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => Promise<unknown>
  onClose: () => void
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const confirm = useMutation({ mutationFn: onConfirm, onSuccess: onClose })
  return (
    <Dialog open onClose={() => !confirm.isPending && onClose()} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{children}</DialogContentText>
        {confirm.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {getErrorMessage(confirm.error)}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={confirm.isPending}>
          Volver
        </Button>
        <Button
          variant="contained"
          color={destructive ? 'error' : 'primary'}
          loading={confirm.isPending}
          onClick={() => confirm.mutate()}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
