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
| ORM           | Prisma (fase 2)                                       | Migraciones y tipado fuerte; se integra bien con TypeScript.                                  |
| Autenticación | JWT + RBAC (fase 1/2)                                 | Roles definidos en el README: admin, gerente, cajero, mesero, cocina.                         |
| Tiempo real   | WebSockets (fase 5)                                   | Actualizar mesas y cocina sin recargar.                                                       |
| Calidad       | TypeScript estricto + Prettier                        | Consistencia y detección temprana de errores.                                                 |

## Estructura

```text
.
├── apps/
│   ├── api/              # API Express 5 (TypeScript)
│   │   └── src/
│   │       ├── data/     # Datos temporales en memoria (fase 1)
│   │       ├── lib/      # Utilidades (errores HTTP)
│   │       ├── middleware/
│   │       └── routes/
│   └── web/              # Panel Next.js (App Router)
│       └── src/
│           ├── app/      # Rutas y layout
│           ├── components/
│           └── lib/      # Cliente de API, formato, datos demo
├── packages/
│   └── shared/           # Tipos, esquemas Zod y etiquetas compartidas
├── docs/
├── docker-compose.yml    # PostgreSQL + Adminer
└── pnpm-workspace.yaml
```

## Flujo de una petición

```text
Navegador → Next.js (SSR) → API /api/v1 → (fase 2) PostgreSQL + Prisma
                     ↓
             @plato/shared (tipos y validaciones)
```

La web consume la API del lado del servidor (`API_URL`). Si la API no está
disponible, el panel usa datos de demostración para no bloquear el desarrollo de
la interfaz.

## API actual

| Método | Ruta                | Descripción                             |
| ------ | ------------------- | --------------------------------------- |
| GET    | `/health`           | Estado del servicio (infraestructura).  |
| GET    | `/api/v1/status`    | Versión, uptime y hora del servidor.    |
| GET    | `/api/v1/mesas`     | Lista de mesas; admite `?estado=libre`. |
| GET    | `/api/v1/mesas/:id` | Detalle de una mesa.                    |

Respuesta estándar:

```json
{ "data": {}, "meta": {} }
```

Error estándar:

```json
{ "error": { "code": "MESA_NOT_FOUND", "message": "..." } }
```

## Siguientes pasos

1. **Persistencia:** Prisma + PostgreSQL, migraciones y seed con el modelo del README.
2. **Autenticación y roles:** JWT, login y permisos por rol.
3. **Pedidos:** crear pedido por mesa, estados y vista de cocina.
4. **Pagos y caja:** cobro, métodos de pago, apertura/cierre y arqueo.
5. **Facturación:** numeración, impuestos y PDF.
6. **Analítica:** dashboard de ventas, productos y rotación.

## Convenciones

- Código y comentarios en español; nombres de API y tipos en inglés cuando sean
  términos técnicos estándar (ej. `source`, `id`).
- Commits siguiendo [Conventional Commits](https://www.conventionalcommits.org/es/).
- Cada cambio de contrato va en `packages/shared` y se refleja en web y API.
- No se commitean `.env`, `dist/` ni `.next/`.
