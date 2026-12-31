import { formatMoney } from '@/shared/lib/format'
import type { Column } from '@/shared/ui/DataTable'
import { Lines } from '@/shared/ui/Lines'

interface Breakdown {
  expensaBaseCalculada: number
  totalOrdinarias: number | null
  totalExtraordinarias: number | null
  totalFondoReserva: number | null
  totalPropietario: number | null
}

/** Expensa con su desglose: por tipo, y cuánto le toca a cada parte si la unidad está alquilada. */
export function expensaColumns<T extends Breakdown>(): Column<T>[] {
  return [
    {
      label: 'Expensa',
      render: (row) => (
        <>
          {formatMoney(row.expensaBaseCalculada)}
          <Lines lines={detail(row)} />
        </>
      ),
      sortBy: (row) => row.expensaBaseCalculada,
      numeric: true,
    },
    {
      label: 'A cargo de',
      render: (row) =>
        row.totalPropietario === null ? (
          'Sin desglose'
        ) : (
          <Lines
            lines={[
              `Propietario ${formatMoney(row.totalPropietario)}`,
              `Inquilino ${formatMoney(row.expensaBaseCalculada - row.totalPropietario)}`,
            ]}
          />
        ),
      numeric: true,
    },
  ]
}

/** Multas y reservas del mes, juntas para que la tabla entre en pantalla. */
export function chargesColumn<
  T extends { totalInfraccionesMes: number; totalAmenitiesMes: number },
>(): Column<T> {
  const total = (row: T) => row.totalInfraccionesMes + row.totalAmenitiesMes
  return {
    label: 'Otros cargos',
    render: (row) => (
      <>
        {formatMoney(total(row))}
        <Lines
          lines={[
            row.totalInfraccionesMes ? `Multas ${formatMoney(row.totalInfraccionesMes)}` : '',
            row.totalAmenitiesMes ? `Reservas ${formatMoney(row.totalAmenitiesMes)}` : '',
          ].filter(Boolean)}
        />
      </>
    ),
    sortBy: total,
    numeric: true,
  }
}

/** Total del mes; abajo, lo que la unidad ya debía o tenía a favor, que va aparte. */
export function totalColumn<T extends { totalPagar: number; saldoAnterior: number | null }>(
  label: string,
): Column<T> {
  return {
    label,
    render: ({ totalPagar, saldoAnterior }) => (
      <>
        <strong>{formatMoney(totalPagar)}</strong>
        {saldoAnterior !== null && saldoAnterior !== 0 && (
          <Lines
            lines={[
              saldoAnterior > 0
                ? `Debía ${formatMoney(saldoAnterior)}`
                : `Tenía a favor ${formatMoney(-saldoAnterior)}`,
            ]}
          />
        )}
      </>
    ),
    sortBy: (row) => row.totalPagar,
    numeric: true,
  }
}

function detail(row: Breakdown): string[] {
  const { totalExtraordinarias: extra, totalFondoReserva: reserve } = row
  if (!extra && !reserve) return [] // Todo ordinario: el desglose repetiría el total.
  return [
    row.totalOrdinarias ? `Ordinaria ${formatMoney(row.totalOrdinarias)}` : '',
    extra ? `Extraordinaria ${formatMoney(extra)}` : '',
    reserve ? `Fondo de reserva ${formatMoney(reserve)}` : '',
  ].filter(Boolean)
}
