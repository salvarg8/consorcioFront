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
- `npm run typecheck`: chequeo estricto de TypeScript (incluye los archivos de configuracion)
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
```

## Docker

`Dockerfile` compila el sitio y lo sirve con Nginx, que manda `/api` al servicio `api`. Se levanta junto con la base y la API desde el repositorio del back, con `docker compose up -d --build`.

## Estructura

```text
src/
  app/
    layout/      menu lateral, selector de consorcio y cuenta
    providers/   store, React Query, tema y avisos
    router/      rutas y permisos por rol
    store/       sesion (token, usuario y consorcio elegido)
    theme/       colores, tipografia y corte diagonal del logo
  features/      una carpeta por pantalla
  shared/
    config/      variables de entorno
    lib/         cliente HTTP, tipos de la API, formatos y validaciones
    ui/          tabla, formularios, dialogos, logo
  test/          tests de pantallas con la API simulada
```

## Pantallas por rol

| Pantalla                                     | ADMIN                 | ENCARGADO             | PROPIETARIO / INQUILINO |
| -------------------------------------------- | --------------------- | --------------------- | ----------------------- |
| Inicio                                       | Cobranza y pendientes | Cobranza y pendientes | Bienvenida              |
| Gastos, Proveedores                          | Si                    | Solo consulta         | No                      |
| Liquidaciones, Pagos, Reservas, Infracciones | Si                    | Si                    | No                      |
| Mis expensas, Mis reservas, Mis multas       | No                    | No                    | Si                      |
| Unidades, Usuarios                           | Si                    | Solo lectura          | No                      |
| Amenities                                    | Si                    | Solo lectura          | Solo lectura            |
| Consorcios                                   | Si                    | No                    | No                      |

Cada unidad tiene su cuenta corriente (`/unidades/:id/cuenta`, o dentro de Mis expensas) y cada pago su recibo para imprimir (`/recibos/:id`).

El rol en el front solo define que se muestra; los permisos los controla el backend.

## Conexion con la API

- Base `/api/v1`. En desarrollo el proxy de Vite la redirige a `VITE_DEV_PROXY_TARGET`.
- Cada pedido manda el consorcio elegido en el header `X-Consorcio-Id`.
- El token dura poco: ante un 401 se renueva con `/auth/refresh` y se repite el pedido. Si la API rechaza la renovacion, vuelve al login.
- La API no filtra ni busca: los listados se traen completos y se filtran en el navegador.

## Identidad visual

- Azul de SRG Soft `#035dca`, definido en `src/app/theme/theme.ts`.
- El logo esta vectorizado en `src/shared/ui/logoPaths.ts` y se usa con `<Logo variant="mark" />` o `"word"`.
- Los botones principales y el menu repiten el corte diagonal de las letras; el indicador de cobranza, el circulo partido.
