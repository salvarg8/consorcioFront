import { useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { download, getErrorMessage, request } from '@/shared/lib/http'
import { useAction } from '@/shared/lib/resources'
import type { Gasto } from '@/shared/lib/types'

const MAX_SIZE = 5 * 1024 * 1024

interface ReceiptDialogProps {
  expense: Gasto
  canEdit: boolean
  onClose: () => void
}

export function ReceiptDialog({ expense, canEdit, onClose }: ReceiptDialogProps) {
  const { id: consorcioId } = useActiveConsorcio()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const { comprobanteNombre: fileName } = expense

  const upload = useAction({
    run: (file: File, consorcioId) => {
      const body = new FormData()
      body.append('archivo', file)
      return request('POST', `/expenses/${expense.id}/receipt`, { consorcioId, body })
    },
    success: 'Comprobante guardado',
    invalidate: ['/expenses'],
  })

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_SIZE) {
      setError('El archivo no puede superar los 5 MB.')
      return
    }
    setError(null)
    try {
      await upload.mutateAsync(file)
      onClose()
    } catch (cause) {
      setError(getErrorMessage(cause))
    }
  }
  const handleDownload = async () => {
    setError(null)
    try {
      await download(`/expenses/${expense.id}/receipt`, consorcioId, fileName ?? 'comprobante')
    } catch {
      setError('No se pudo descargar el comprobante. Probá de nuevo.')
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Comprobante</DialogTitle>
      <DialogContent>
        <DialogContentText>{expense.descripcion}</DialogContentText>
        <Box sx={{ mt: 2, fontWeight: 600, overflowWrap: 'anywhere' }}>
          {fileName ?? 'Todavía no tiene comprobante'}
        </Box>
        {canEdit && (
          <>
            <DialogContentText variant="body2" sx={{ mt: 1 }}>
              PDF, JPG o PNG de hasta 5 MB.
            </DialogContentText>
            <input
              ref={input}
              type="file"
              hidden
              aria-label="Archivo del comprobante"
              accept="application/pdf,image/jpeg,image/png"
              onChange={(event) => {
                void handleFile(event.target.files?.[0])
                event.target.value = '' // Permite volver a elegir el mismo archivo.
              }}
            />
          </>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Cerrar</Button>
        {fileName && <Button onClick={() => void handleDownload()}>Descargar</Button>}
        {canEdit && (
          <Button
            variant="contained"
            loading={upload.isPending}
            onClick={() => input.current?.click()}
          >
            {fileName ? 'Reemplazar' : 'Elegir archivo'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
