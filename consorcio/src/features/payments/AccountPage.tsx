import { useState } from 'react'
import { Box, Button } from '@mui/material'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/shared/ui/PageHeader'
import { AccountStatement } from './AccountStatement'
import { RegisterPaymentDialog } from './RegisterPaymentDialog'
import { useAccount } from './useAccount'

export function AccountPage() {
  const unitId = Number(useParams().id)
  const { data } = useAccount(unitId)
  const [paying, setPaying] = useState(false)
  return (
    <>
      <PageHeader
        title={
          data ? `Cuenta de la unidad ${data.unidadFuncionalIdentificador}` : 'Cuenta corriente'
        }
        description="Todo lo que se le cargó y lo que pagó, con el saldo después de cada movimiento."
        actions={
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button component={Link} to="/unidades">
              Ver unidades
            </Button>
            {data && (
              <Button variant="contained" onClick={() => setPaying(true)}>
                Registrar pago
              </Button>
            )}
          </Box>
        }
      />
      <AccountStatement unitId={unitId} />
      {paying && data && (
        <RegisterPaymentDialog
          unit={{ id: unitId, identificador: data.unidadFuncionalIdentificador }}
          balance={data.saldo}
          onClose={() => setPaying(false)}
        />
      )}
    </>
  )
}
