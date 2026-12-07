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
- *(Opcional / futuro)* Integración con facturación electrónica según la normativa del país.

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
- *(Futuro)* Inventario e insumos con recetas.

## 👥 Roles y permisos

| Rol | Qué puede hacer |
|---|---|
| **Administrador / Dueño** | Acceso total: configuración, reportes, usuarios, catálogo, auditoría. |
| **Gerente / Supervisor** | Autorizar anulaciones y descuentos, cierres de caja, ver reportes. |
| **Cajero** | Cobrar, facturar, abrir y cerrar caja. |
| **Mesero** | Abrir mesas, tomar pedidos, solicitar la cuenta. |
| **Cocina / Barra** | Ver y actualizar el estado de los pedidos en preparación. |

> Los permisos deben ser configurables y toda acción sensible requiere registro de usuario y marca de tiempo.

## 🔄 Flujo de operación

```text
Cliente llega → Mesero abre mesa → Toma pedido → Cocina/Barra prepara
      → Mesero entrega → Cliente pide la cuenta → Cajero cobra
      → Se genera la factura → Mesa queda libre → Todo queda en el histórico
```

## 🏗️ Arquitectura y stack tecnológico

> ⚠️ **Por definir.** Propuesta inicial (ajustar según decisiones del proyecto):

| Capa | Opción sugerida |
|---|---|
| Frontend | React / Next.js + TypeScript |
| Backend | Node.js (NestJS / Express) + TypeScript |
| Base de datos | PostgreSQL |
| ORM | Prisma / TypeORM |
| Autenticación | JWT + control de roles (RBAC) |
| Tiempo real | WebSockets (para mesas y cocina) |
| Reportes / gráficas | Chart.js / Recharts |
| Contenedores | Docker + Docker Compose |
| Pruebas | Jest / Vitest + Playwright |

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

> Los comandos dependen del stack final. Ejemplo con Node.js + PostgreSQL:

```bash
# 1. Clonar el repositorio
git clone https://github.com/<tu-usuario>/<nombre-del-proyecto>.git
cd <nombre-del-proyecto>

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env

# 4. Levantar la base de datos (opcional, con Docker)
docker compose up -d

# 5. Ejecutar migraciones y datos iniciales
npm run db:migrate
npm run db:seed

# 6. Iniciar en modo desarrollo
npm run dev
```

## 🔐 Variables de entorno

```env
# Aplicación
PORT=3000
NODE_ENV=development

# Base de datos
DATABASE_URL=postgresql://usuario:clave@localhost:5432/restaurante

# Autenticación
JWT_SECRET=cambia-esto
JWT_EXPIRES_IN=8h

# Facturación
INVOICE_PREFIX=FAC
TAX_RATE=0.19
```

## 📁 Estructura del proyecto

```text
.
├── apps/
│   ├── web/            # Frontend
│   └── api/            # Backend
├── packages/
│   └── shared/         # Tipos y utilidades compartidas
├── docs/               # Documentación y diagramas
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🗺️ Roadmap

- [ ] **Fase 1 — MVP:** autenticación y roles, gestión de mesas, catálogo, pedidos, cobro básico.
- [ ] **Fase 2 — Control:** caja y turnos, anulaciones con autorización, auditoría, histórico con filtros.
- [ ] **Fase 3 — Facturación:** numeración, impuestos, PDF y envío por correo.
- [ ] **Fase 4 — Data:** dashboard y reportes (ventas, productos, rotación, desempeño).
- [ ] **Fase 5 — Operación avanzada:** vista de cocina en tiempo real, inventario, reservas.
- [ ] **Fase 6 — Escala:** multi-sucursal, integración con facturación electrónica, app móvil/PWA.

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
