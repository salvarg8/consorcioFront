# Consorcio ERP Frontend

Frontend empresarial para gestion de consorcios, autenticacion por roles y modulos operativos.

## Requisitos
- Node.js 20+
- npm 10+

## Instalacion
```bash
npm install
```

## Scripts
- `npm run dev`: entorno local con Vite
- `npm run build`: build de produccion
- `npm run preview`: preview del build
- `npm run typecheck`: chequeo estricto de TypeScript
- `npm run lint`: linting con ESLint
- `npm run lint:fix`: correcciones automaticas
- `npm run format`: validacion de formato
- `npm run format:write`: formateo automatico
- `npm run test`: tests con Vitest

## Variables de entorno
```env
VITE_API_BASE_URL=/api/v1
VITE_DEV_PROXY_TARGET=http://localhost:8080
VITE_APP_NAME=Consorcio ERP
VITE_USE_MOCKS=false
```

## Estructura
```text
src/
  app/
    layout/
    providers/
    router/
    store/
    theme/
  features/
    auth/
    dashboard/
    users/
    consorcios/
    units/
    amenities/
    reservations/
    infractions/
    payments/
    reports/
  shared/
    config/
    lib/
      http/
      query/
    ui/
      crud/
      feedback/
      layout/
  test/
```

## Endpoints alineados
Base: `/api/v1`
- Auth: `/auth/login`, `/auth/refresh`
- Consorcios: `/consorcios`
- Users: `/users`
- Units: `/units`
- Amenities: `/amenities`
- Reservations: `/reservations`, `/reservations/{id}/confirm`, `/reservations/{id}/cancel`
- Infractions: `/infractions`, `/infractions/{id}/status`
- Payments: `/payments`, `/payments/{id}/pay`

## Notas
- El frontend usa proxy de Vite para evitar CORS en desarrollo.
- Los ABMs y vistas operativas estan protegidos por rol `ADMIN`.
