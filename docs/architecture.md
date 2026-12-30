# Arquitectura de Plato

## Objetivo

Centralizar la operación de un restaurante (mesas, pedidos, pagos, facturación y
auditoría) con trazabilidad completa y datos accionables para el negocio.

## Decisiones tomadas

| Tema          | Decisión                                              | Motivo                                                                                        |
| ------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Repositorio   | Monorepo con `pnpm` workspaces                        | Un solo lugar para web, API y contratos compartidos; instalación única y versionado conjunto. |
| Frontend      | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 | SSR, rutas y UI rápida; buen soporte para paneles de operación.                               |
| Backend       | Node.js + Express 5 + TypeScript                      | API ligera y explícita para el MVP; se puede migrar a NestJS si crece la complejidad.         |
| Contratos     | `packages/shared` con tipos y esquemas Zod            | La web y la API comparten estados, entidades y validaciones; menos duplicación y errores.     |
| Base de datos | PostgreSQL 17                                         | Relacional, transaccional y adecuada para caja, facturación y auditoría.                      |
| ORM           | Prisma 5.22.0                                         | Migraciones y tipado fuerte; se integra bien con TypeScript.                                  |
| Autenticación | JWT + RBAC (fase 1/2)                                 | Roles definidos en el README: admin, gerente, cajero, mesero, cocina.                         |
| Tiempo real   | WebSockets (fase 5)                                   | Actualizar mesas y cocina sin recargar.                                                       |
| Calidad       | TypeScript estricto + Prettier                        | Consistencia y detección temprana de errores.                                                 |

## Estructura

```text
.
├── backend/                # API Express 5 (TypeScript)
│   └── src/
│       ├── lib/            # Utilidades (errores HTTP, Prisma, Auth)
│       ├── middleware/     # Auth, RBAC, validación
│       ├── routes/         # Endpoints /api/v1 (auth, mesas, categorias, productos, pedidos, pagos)
│       └── prisma/         # Schema, migraciones, seed
├── frontend/               # Panel Next.js (App Router)
│   └── src/
│       ├── app/            # Rutas y layout
│       ├── components/
│       └── lib/            # Cliente de API, formato, datos demo
├── packages/
│   └── shared/             # Tipos, esquemas Zod y etiquetas compartidas
├── docs/
├── docker-compose.yml      # PostgreSQL 17 + Adminer
└── pnpm-workspace.yaml
```

## Flujo de una petición

```text
Navegador → Next.js (SSR) → API /api/v1 → PostgreSQL + Prisma
                     ↓
             @plato/shared (tipos y validaciones)
```

La web consume la API del lado del servidor (`API_URL`). Si la API no está
disponible, el panel usa datos de demostración para no bloquear el desarrollo de
la interfaz.

## Estado actual (30-dic-2026)

### Backend — MVP Fase 1 **completo**

- **Auth**: login, refresh, me
- **Mesas**: CRUD + cambio estado (libre/ocupada/por_cobrar/reservada/fuera_de_servicio)
- **Catálogo**: Categorías CRUD, Productos CRUD + toggle disponibilidad
- **Pedidos**: listar, crear, actualizar, líneas (CRUD), vista cocina
- **Pagos/Facturación**: registrar pagos, generar facturas, cierre atómico de mesa
- Prisma schema: 14 modelos, 8 enums. Seed: 8 usuarios, 6 categorías, 24 productos, 10 mesas

### Frontend — Fase 1 **completo**

| Página | Estado | Commit / Historia |
|--------|--------|-------------------|
| `/login` | Completa | F-010 |
| `/mesas` | Conectada a API + fallback demo | F-011 |
| `/catalogo` | Conectada a API + fallback demo | F-012 |
| `/pedidos` | Conectada a API + fallback demo | F-013 |
| `/pagos` | Conectada a API + fallback demo | F-019 |

Las reglas y patrones de UI (autenticación, modales, RBAC, fallback demo, etc.) viven en `frontend/src/AGENTS.md`; no se repiten aquí.

### Base de datos

- PostgreSQL 17 via Docker Compose (no corre por defecto)
- Prisma 5.22.0 con migraciones y seed funcional

## API actual (MVP Fase 1 completa)

| Método | Ruta | Descripción |
| ------ | ---- | ----------- |
| GET | `/health` | Estado del servicio (infraestructura). |
| GET | `/api/v1/status` | Versión, uptime y hora del servidor. |
| **Auth** | | |
| POST | `/api/v1/auth/login` | Login (email, password) → access + refresh token. |
| POST | `/api/v1/auth/refresh` | Renueva access token con refresh token. |
| GET | `/api/v1/auth/me` | Usuario autenticado actual. |
| **Mesas** | | |
| GET | `/api/v1/mesas` | Lista mesas; `?estado=libre`. |
| GET | `/api/v1/mesas/:id` | Detalle de mesa. |
| POST | `/api/v1/mesas` | Crear mesa (auth, `mesas:write`). |
| PUT | `/api/v1/mesas/:id` | Actualizar mesa (auth, `mesas:write`). |
| PATCH | `/api/v1/mesas/:id/estado` | Cambiar solo estado (auth, `mesas:write`). |
| DELETE | `/api/v1/mesas/:id` | Eliminar mesa (auth, `mesas:write`). |
| **Categorías** | | |
| GET | `/api/v1/categorias` | Lista categorías; `?activas=true`. |
| GET | `/api/v1/categorias/:id` | Detalle categoría. |
| POST | `/api/v1/categorias` | Crear (auth, `productos:write`). |
| PUT | `/api/v1/categorias/:id` | Actualizar (auth, `productos:write`). |
| DELETE | `/api/v1/categorias/:id` | Eliminar (auth, `productos:write`). |
| **Productos** | | |
| GET | `/api/v1/productos` | Lista; filtros `categoriaId`, `disponible`, `q`. |
| GET | `/api/v1/productos/:id` | Detalle producto. |
| POST | `/api/v1/productos` | Crear (auth, `productos:write`). |
| PUT | `/api/v1/productos/:id` | Actualizar (auth, `productos:write`). |
| PATCH | `/api/v1/productos/:id/disponibilidad` | Toggle disponible (auth, `productos:write`). |
| DELETE | `/api/v1/productos/:id` | Eliminar (auth, `productos:write`). |
| **Pedidos** | | |
| GET | `/api/v1/pedidos` | Lista con filtros (mesa, estado, mesero, fechas). |
| GET | `/api/v1/pedidos/:id` | Detalle con líneas. |
| POST | `/api/v1/pedidos` | Crear por mesa (auth, `pedidos:write`). |
| PUT | `/api/v1/pedidos/:id` | Actualizar estado/notas (auth, `pedidos:write`). |
| POST | `/api/v1/pedidos/:id/detalles` | Agregar línea (auth, `pedidos:write`). |
| PUT | `/api/v1/pedidos/:id/detalles/:detalleId` | Actualizar línea (auth, `pedidos:write`). |
| DELETE | `/api/v1/pedidos/:id/detalles/:detalleId` | Eliminar línea (auth, `pedidos:write`). |
| GET | `/api/v1/pedidos/cocina` | Vista cocina (rol COCINA/ADMIN/GERENTE). |
| **Pagos / Facturación** | | |
| POST | `/api/v1/pagos` | Registrar pago (auth, `pagos:write`). |
| GET | `/api/v1/pagos/pedido/:id` | Pagos de un pedido. |
| POST | `/api/v1/pagos/facturas` | Generar factura (auth, `facturas:write`). |
| GET | `/api/v1/pagos/facturas/pedido/:id` | Factura de un pedido. |
| POST | `/api/v1/pagos/mesas/:mesaId/cerrar` | Cierre atómico: paga + factura + libera mesa. |

Respuesta estándar: `{ "data": {}, "meta": {} }`
Error estándar: `{ "error": { "code": "...", "message": "..." } }`

## Siguientes pasos (post-MVP)

1. ~~Frontend UI — Pagos: Conectar `/pagos` a endpoints de pagos, facturación y cierre atómico de mesa.~~ (Hecho — F-019)
2. **Caja y turnos:** Apertura/cierre de caja, arqueo, movimientos, diferencias (Fase 2).
3. **Anulaciones con autorización:** Flujos de aprobación GERENTE/ADMIN (Fase 2).
4. **Auditoría completa:** Log automático en todas las escrituras sensibles (Fase 2).
5. **Histórico con filtros:** Reportes de ventas, pedidos, pagos, anulaciones (Fase 2).
6. **Facturación PDF:** Generar PDF de factura, envío por correo (Fase 3).
7. **Analítica / Dashboard:** Ventas, productos, rotación, desempeño meseros (Fase 4).
8. **Tiempo real (WebSockets):** Vista cocina/mesas en vivo sin polling (Fase 5).
9. **Tests:** Vitest (unit) + Playwright (E2E).

## Convenciones

- Código y comentarios en español; nombres de API y tipos en inglés cuando sean
  términos técnicos estándar (ej. `source`, `id`).
- Commits siguiendo [Conventional Commits](https://www.conventionalcommits.org/es/).
- Cada cambio de contrato va en `packages/shared` y se refleja en web y API.
- No se commitean `.env`, `dist/` ni `.next/`.