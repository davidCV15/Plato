# 🍽️ Plato — Gestión Integral de Restaurantes

> Aplicación web para administrar mesas, pedidos, pagos y facturación de un restaurante, con un enfoque central: **control real de la operación y datos accionables para el negocio**.

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-yellow)
![Licencia](https://img.shields.io/badge/licencia-por%20definir-lightgrey)

---

## 📌 Tabla de contenidos

1. [Descripción](#-descripción)
2. [Problema que resuelve](#-problema-que-resuelve)
3. [Características principales](#-características-principales)
4. [Roles y permisos](#-roles-y-permisos)
5. [Flujo de operación](#-flujo-de-operación)
6. [Arquitectura y stack tecnológico](#-arquitectura-y-stack-tecnológico)
7. [Modelo de datos (resumen)](#-modelo-de-datos-resumen)
8. [Instalación](#-instalación)
9. [Variables de entorno](#-variables-de-entorno)
10. [Estructura del proyecto](#-estructura-del-proyecto)
11. [Roadmap](#-roadmap)
12. [Contribuir](#-contribuir)
13. [Licencia](#-licencia)

---

## 📖 Descripción

Este proyecto es una plataforma web que centraliza la operación diaria de un restaurante: desde que un cliente se sienta en una mesa hasta que paga y recibe su factura. Cada acción (abrir una mesa, tomar un pedido, anular un producto, cobrar) queda **registrada y trazable**, lo que permite no solo operar con orden, sino también **analizar el negocio con datos reales**.

### Estado actual

- [x] Base del monorepo: web, API y contratos compartidos (`@plato/shared`).
- [x] Panel de operación con mapa de mesas (datos en memoria / demostración).
- [x] Persistencia con PostgreSQL + Prisma (schema completo, migraciones, seed).
- [x] Autenticación JWT + RBAC (5 roles, permisos granulares).
- [x] CRUD Mesas, Categorías, Productos.
- [x] Pedidos: crear, líneas, estados, vista cocina.
- [x] Pagos: efectivo/tarjeta/transferencia/mixto, cierre mesa atómico.
- [x] Facturación: numeración consecutiva, IVA desglosado, cliente opcional.
- [ ] Frontend UI conectado a todos los endpoints.
- [ ] Caja/turnos, anulaciones con autorización, auditoría (Fase 2).
- [ ] Tests (Vitest + Playwright).

## ❗ Problema que resuelve

Muchos restaurantes pequeños y medianos operan con libretas, hojas de cálculo o sistemas aislados, lo que genera:

- Pérdidas por pedidos no registrados o productos no cobrados.
- Falta de trazabilidad: ¿quién anuló esta cuenta? ¿quién dio este descuento?
- Cierres de caja descuadrados.
- Ausencia de datos para decidir (qué se vende más, cuáles son las horas pico, cuánto rota cada mesa).

Esta aplicación busca resolverlo con **un único sistema que registra todo y convierte esos registros en información útil**.

## ✨ Características principales

### 🪑 Gestión de mesas

- Mapa/listado de mesas con estados: `libre`, `ocupada`, `por cobrar`, `reservada`, `fuera de servicio`.
- Apertura y cierre de mesa con registro de hora y responsable.
- Traslado de pedidos entre mesas y unión/división de cuentas.

### 🧾 Control de pedidos

- Creación de pedidos por mesa, con productos, cantidades y notas especiales.
- Estados del pedido: `pendiente` → `en preparación` → `listo` → `entregado` → `cobrado`.
- Anulaciones y cambios con **motivo obligatorio** y registro de quién los hizo.
- Vista para cocina/barra con los pedidos en curso.

### 💳 Pagos

- Múltiples métodos de pago: efectivo, tarjeta, transferencia, pago mixto.
- División de cuenta (por persona o por producto).
- Propinas, descuentos y cortesías con control de autorización.
- Apertura y cierre de caja con arqueo y diferencias.

### 🧮 Facturación

- Generación de facturas/comprobantes por cada venta.
- Numeración consecutiva y desglose de impuestos configurable.
- Exportación a PDF y envío por correo.
- _(Opcional / futuro)_ Integración con facturación electrónica según la normativa del país.

### 🗂️ Histórico

- Registro completo e inmutable de ventas, pedidos, pagos y anulaciones.
- Búsqueda y filtros por fecha, mesa, mesero, método de pago, estado, etc.
- Bitácora de auditoría: quién hizo qué y cuándo.

### 📊 Data y analítica

- Ventas por día, semana, mes y rango personalizado.
- Productos más y menos vendidos.
- Ticket promedio, rotación de mesas y tiempos de atención.
- Horas y días pico.
- Desempeño por mesero/turno.
- Reporte de anulaciones, descuentos y cortesías.
- Exportación de reportes (CSV / Excel / PDF).

### 📦 Catálogo

- Productos y categorías, precios, disponibilidad y variantes/adicionales.
- _(Futuro)_ Inventario e insumos con recetas.

## 👥 Roles y permisos

| Rol                       | Qué puede hacer                                                       |
| ------------------------- | --------------------------------------------------------------------- |
| **Administrador / Dueño** | Acceso total: configuración, reportes, usuarios, catálogo, auditoría. |
| **Gerente / Supervisor**  | Autorizar anulaciones y descuentos, cierres de caja, ver reportes.    |
| **Cajero**                | Cobrar, facturar, abrir y cerrar caja.                                |
| **Mesero**                | Abrir mesas, tomar pedidos, solicitar la cuenta.                      |
| **Cocina / Barra**        | Ver y actualizar el estado de los pedidos en preparación.             |

> Los permisos deben ser configurables y toda acción sensible requiere registro de usuario y marca de tiempo.

## 🔄 Flujo de operación

```text
Cliente llega → Mesero abre mesa → Toma pedido → Cocina/Barra prepara
      → Mesero entrega → Cliente pide la cuenta → Cajero cobra
      → Se genera la factura → Mesa queda libre → Todo queda en el histórico
```

## 🏗️ Arquitectura y stack tecnológico

| Capa                  | Tecnología                                            |
| --------------------- | ----------------------------------------------------- |
| Repositorio           | Monorepo con pnpm workspaces                          |
| Frontend              | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 |
| Backend               | Node.js + Express 5 + TypeScript                      |
| Contratos compartidos | `@plato/shared` (tipos + esquemas Zod)                |
| Base de datos         | PostgreSQL 17 (Docker Compose)                        |
| ORM                   | Prisma — pendiente (fase 2)                           |
| Autenticación         | JWT + control de roles (RBAC) — pendiente             |
| Tiempo real           | WebSockets — pendiente (fase 5)                       |
| Reportes / gráficas   | Por definir (fase 4)                                  |
| Pruebas               | Por definir                                           |
| Calidad               | TypeScript estricto + Prettier                        |

> Las decisiones completas y los siguientes pasos están documentados en
> [`docs/architecture.md`](docs/architecture.md).

## 🗃️ Modelo de datos (resumen)

Entidades principales:

- **Usuario** (rol, estado)
- **Mesa** (número, capacidad, estado, zona)
- **Producto** / **Categoría**
- **Pedido** (mesa, mesero, estado, fechas)
- **DetallePedido** (producto, cantidad, precio, notas, estado)
- **Pago** (método, monto, propina, referencia)
- **Factura** (número, impuestos, total, cliente)
- **Caja / Turno** (apertura, cierre, diferencia)
- **Auditoría** (usuario, acción, entidad, antes/después, fecha)

```text
Mesa 1───* Pedido 1───* DetallePedido *───1 Producto
Pedido 1───* Pago
Pedido 1───1 Factura
Usuario 1───* Pedido / Pago / Auditoría
```

## 🚀 Instalación

Requisitos: Node.js 22+ y pnpm 10+.

```bash
# 1. Clonar el repositorio
git clone https://github.com/davidCV15/Plato.git
cd Plato

# 2. Instalar dependencias (una sola vez para todo el monorepo)
pnpm install

# 3. Configurar variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 4. Levantar web y API en modo desarrollo
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000
- Health: http://localhost:4000/health

### Base de datos

```bash
docker compose up -d   # PostgreSQL 17 en :5432, Adminer en :8080
pnpm --filter @plato/backend prisma:migrate   # corre migraciones
pnpm --filter @plato/backend prisma:seed      # carga datos demo
# Opcional:
pnpm --filter @plato/backend prisma:studio    # GUI en :5555
```

### Scripts útiles

| Comando | Qué hace |
| ------- | -------- |
| `pnpm dev` | Frontend + Backend + watch de contratos |
| `pnpm dev:frontend` | Solo el frontend |
| `pnpm dev:backend` | Solo el backend |
| `pnpm build` | Compila shared, backend y frontend |
| `pnpm typecheck` | Verifica tipos en todo el monorepo |
| `pnpm format` | Formatea con Prettier |
| `pnpm --filter @plato/backend prisma:generate` | Genera Prisma Client |
| `pnpm --filter @plato/backend prisma:migrate` | Migraciones (dev) |
| `pnpm --filter @plato/backend prisma:migrate:deploy` | Migraciones (prod) |
| `pnpm --filter @plato/backend prisma:seed` | Seed datos demo |
| `pnpm --filter @plato/backend prisma:studio` | GUI Prisma Studio |
| `pnpm --filter @plato/backend db:reset` | Reset BD (¡cuidado!) |

## 🔐 Variables de entorno

Cada aplicación tiene su propio archivo de ejemplo:

| Archivo                    | Variables                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `backend/.env.example`     | `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `INVOICE_PREFIX`, `TAX_RATE` |
| `frontend/.env.example`    | `API_URL` (URL del servidor de la API)                                                                          |
| `.env.example` (raíz)      | Credenciales de PostgreSQL para Docker Compose                                                                  |

Ejemplo para la API:

```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://plato:plato@localhost:5432/plato
JWT_SECRET=cambia-esto-en-produccion
JWT_EXPIRES_IN=8h
INVOICE_PREFIX=FAC
TAX_RATE=0.19
```

> Nunca subas los archivos `.env` reales al repositorio.

## 📁 Estructura del proyecto

```text
.
├── backend/                  # API Express 5 (TypeScript)
│   └── src/
│       ├── lib/              # Utilidades (errores HTTP, Prisma, Auth)
│       ├── middleware/       # Auth, RBAC, validación
│       ├── routes/           # Endpoints /api/v1
│       └── prisma/           # Schema, migraciones, seed
├── frontend/                 # Panel Next.js 16 (App Router)
│   └── src/
│       ├── app/              # Layout y páginas
│       ├── components/       # UI (mesas, indicadores, header)
│       └── lib/              # Cliente API, formato, datos demo
├── packages/
│   └── shared/               # Tipos, esquemas Zod y etiquetas
│       └── src/
├── docs/
│   └── architecture.md       # Decisiones y siguientes pasos
├── docker-compose.yml        # PostgreSQL 17 + Adminer
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── README.md
```

## 🗺️ Roadmap

- [x] **Fase 1 — MVP (Backend):** autenticación y roles, gestión de mesas, catálogo, pedidos, cobro básico, facturación.
- [ ] **Fase 1 — Frontend:** Conectar UI a todos los endpoints (auth, mesas, catálogo, pedidos, pagos).
- [ ] **Fase 2 — Control:** caja y turnos, anulaciones con autorización, auditoría, histórico con filtros.
- [ ] **Fase 3 — Facturación PDF:** Generar PDF, envío por correo.
- [ ] **Fase 4 — Data:** dashboard y reportes (ventas, productos, rotación, desempeño).
- [ ] **Fase 5 — Operación avanzada:** vista de cocina en tiempo real (WebSockets), inventario, reservas.
- [ ] **Fase 6 — Escala:** multi-sucursal, integración con facturación electrónica, app móvil/PWA.
- [ ] **Tests:** Vitest (unit) + Playwright (E2E).

## 🤝 Contribuir

1. Haz un fork del repositorio.
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`.
3. Haz commit de tus cambios: `git commit -m "feat: agrega nueva funcionalidad"`.
4. Sube la rama: `git push origin feature/nueva-funcionalidad`.
5. Abre un Pull Request describiendo el cambio.

Se recomienda seguir [Conventional Commits](https://www.conventionalcommits.org/es/).

## 📄 Licencia

Por definir (por ejemplo, MIT). Consulta el archivo `LICENSE` cuando esté disponible.

---

<p align="center">Hecho con ☕ para restaurantes que quieren operar con control y decidir con datos.</p>