import type { RouteObject } from 'react-router-dom'
import { AppLayout } from '@/app/layout/AppLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { Loading } from '@/shared/ui/Feedback'
import { ErrorPage } from './ErrorPage'
import { RequireRole, RequireSession } from './guards'
import { NotFoundPage } from './NotFoundPage'

const page = (path: string, load: () => Promise<React.ComponentType>): RouteObject => ({
  path,
  lazy: async () => ({ Component: await load() }),
})

export const routes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Loading />,
    children: [
      { path: '/login', element: <LoginPage /> },
      page(
        '/olvide-clave',
        async () => (await import('@/features/auth/ForgotPasswordPage')).ForgotPasswordPage,
      ),
      page(
        '/nueva-clave',
        async () => (await import('@/features/auth/NewPasswordPage')).NewPasswordPage,
      ),
      {
        element: <RequireSession />,
        children: [
          {
            element: <AppLayout />,
            children: [
              page('/', async () => (await import('@/features/dashboard/HomePage')).HomePage),
              page(
                '/amenities',
                async () => (await import('@/features/amenities/AmenitiesPage')).AmenitiesPage,
              ),
              page(
                '/recibos/:id',
                async () => (await import('@/features/payments/ReceiptPage')).ReceiptPage,
              ),
              {
                element: <RequireRole roles={['PROPIETARIO', 'INQUILINO']} />,
                children: [
                  page(
                    '/mis-expensas',
                    async () => (await import('@/features/portal/MyPaymentsPage')).MyPaymentsPage,
                  ),
                  page(
                    '/mis-reservas',
                    async () =>
                      (await import('@/features/portal/MyReservationsPage')).MyReservationsPage,
                  ),
                  page(
                    '/mis-multas',
                    async () =>
                      (await import('@/features/portal/MyInfractionsPage')).MyInfractionsPage,
                  ),
                ],
              },
              {
                element: <RequireRole roles={['ADMIN', 'ENCARGADO']} />,
                children: [
                  page(
                    '/unidades',
                    async () => (await import('@/features/units/UnitsPage')).UnitsPage,
                  ),
                  page(
                    '/unidades/:id/cuenta',
                    async () => (await import('@/features/payments/AccountPage')).AccountPage,
                  ),
                  page(
                    '/usuarios',
                    async () => (await import('@/features/users/UsersPage')).UsersPage,
                  ),
                  page(
                    '/reservas',
                    async () =>
                      (await import('@/features/reservations/ReservationsPage')).ReservationsPage,
                  ),
                  page(
                    '/infracciones',
                    async () =>
                      (await import('@/features/infractions/InfractionsPage')).InfractionsPage,
                  ),
                  page(
                    '/gastos',
                    async () => (await import('@/features/expenses/ExpensesPage')).ExpensesPage,
                  ),
                  page(
                    '/proveedores',
                    async () => (await import('@/features/providers/ProvidersPage')).ProvidersPage,
                  ),
                  page(
                    '/pagos',
                    async () => (await import('@/features/payments/PaymentsPage')).PaymentsPage,
                  ),
                  page(
                    '/liquidaciones',
                    async () =>
                      (await import('@/features/liquidaciones/LiquidacionesPage'))
                        .LiquidacionesPage,
                  ),
                ],
              },
              {
                element: <RequireRole roles={['ADMIN']} />,
                children: [
                  page(
                    '/consorcios',
                    async () =>
                      (await import('@/features/consorcios/ConsorciosPage')).ConsorciosPage,
                  ),
                ],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]
