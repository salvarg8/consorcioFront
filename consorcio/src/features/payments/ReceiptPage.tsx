import { useState, type ReactNode } from 'react'
import {
  Alert,
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { Link, useParams } from 'react-router-dom'
import { useCurrentUser } from '@/app/store'
import { useActiveConsorcio } from '@/shared/lib/activeConsorcio'
import { formatDate, formatMoney } from '@/shared/lib/format'
import { request } from '@/shared/lib/http'
import { medioPagoLabels } from '@/shared/lib/labels'
import { ACCOUNT_KEYS, useAction } from '@/shared/lib/resources'
import type { Cobro } from '@/shared/lib/types'
import { requiredText } from '@/shared/lib/validation'
import { ErrorState, Loading } from '@/shared/ui/Feedback'
import { FormDialog } from '@/shared/ui/FormDialog'
import { Figure } from '@/shared/ui/Figure'
import { PageHeader } from '@/shared/ui/PageHeader'

const voidSchema = z.object({ motivo: requiredText('Contá por qué se anula') })

export function ReceiptPage() {
  const { id } = useParams()
  const consorcio = useActiveConsorcio()
  const { rol } = useCurrentUser()
  const isStaff = rol === 'ADMIN' || rol === 'ENCARGADO'
  const { data, error, refetch } = useQuery({
    queryKey: ['/collections', consorcio.id, id],
    queryFn: ({ signal }) =>
      request<Cobro>('GET', `/collections/${id}`, { consorcioId: consorcio.id, signal }),
  })
  const [voiding, setVoiding] = useState(false)
  const annul = useAction({
    run: (body: z.infer<typeof voidSchema>, consorcioId) =>
      request('POST', `/collections/${id}/void`, { consorcioId, body }),
    success: 'Recibo anulado',
    invalidate: ACCOUNT_KEYS,
  })
  if (!data) {
    return error ? <ErrorState error={error} onRetry={() => void refetch()} /> : <Loading />
  }

  return (
    <Box sx={{ maxWidth: 720 }}>
      <PageHeader
        title={`Recibo N.º ${data.numero}`}
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, displayPrint: 'none' }}>
            <Button
              component={Link}
              to={isStaff ? `/unidades/${data.unidadFuncionalId}/cuenta` : '/mis-expensas'}
            >
              Ver cuenta
            </Button>
            {rol === 'ADMIN' && !data.anulacion && (
              <Button color="error" onClick={() => setVoiding(true)}>
                Anular
              </Button>
            )}
            <Button variant="contained" onClick={() => window.print()}>
              Imprimir
            </Button>
          </Box>
        }
      />
      {data.anulacion && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <strong>Recibo anulado</strong> el {formatDate(data.anulacion.fecha)} por{' '}
          {data.anulacion.anuladoPor}. Motivo: {data.anulacion.motivo}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Typography variant="h2">{consorcio.nombre}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
          {[consorcio.direccion, consorcio.ciudad, consorcio.cuit && `CUIT ${consorcio.cuit}`]
            .filter(Boolean)
            .join(', ')}
        </Typography>
        <Figure label="Recibimos" value={formatMoney(data.monto)} />
        <Box
          component="dl"
          sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 24px', my: 3 }}
        >
          <Detail label="Unidad">{data.unidadFuncionalIdentificador}</Detail>
          <Detail label="Fecha">{formatDate(data.fecha)}</Detail>
          <Detail label="Medio de pago">{medioPagoLabels[data.medio]}</Detail>
          <Detail label="Registrado por">{data.registradoPor}</Detail>
          {data.observaciones && <Detail label="Observaciones">{data.observaciones}</Detail>}
        </Box>
        <TableContainer>
          <Table size="small" aria-label="Qué se pagó">
            <TableHead>
              <TableRow>
                <TableCell>Se aplicó a</TableCell>
                <TableCell align="right">Capital</TableCell>
                <TableCell align="right">Interés</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.imputaciones.map(({ concepto, capital, interes }, index) => (
                <TableRow key={index}>
                  <TableCell>{concepto}</TableCell>
                  <TableCell align="right">{formatMoney(capital)}</TableCell>
                  <TableCell align="right">{formatMoney(interes)}</TableCell>
                </TableRow>
              ))}
              {data.aFavor > 0 && (
                <TableRow>
                  <TableCell>Saldo a favor para la próxima expensa</TableCell>
                  <TableCell align="right">{formatMoney(data.aFavor)}</TableCell>
                  <TableCell />
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      {voiding && (
        <FormDialog
          title={`¿Anular el recibo N.º ${data.numero}?`}
          description={`Los ${formatMoney(data.monto)} dejan de contar como pagados: la unidad vuelve a deber lo que cancelaban, con el interés que corresponda. El recibo queda visible como anulado. No se puede deshacer.`}
          schema={voidSchema}
          fields={[{ name: 'motivo', label: 'Motivo', type: 'multiline' }]}
          defaultValues={{ motivo: '' }}
          submitLabel="Anular recibo"
          onSubmit={annul.mutateAsync}
          onClose={() => setVoiding(false)}
        />
      )}
    </Box>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <Box component="dt" sx={{ color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
        {children}
      </Box>
    </>
  )
}
