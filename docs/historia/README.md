# Historia, nota por nota

Una nota por feature o incidente: qué pasó, mediciones, decisiones y por qué. Se leen bajo demanda (`grep -l "palabra" docs/historia/*.md`), nunca se cargan solas. Las reglas vigentes que salen de aquí van destiladas a `docs/reglas/`.

| Nota | Fecha | Qué fue |
|---|---|---|
| [F-001](F-001.md) | 2026-12-20 | Validación de acceso a recursos en endpoints: la API no verificaba acceso al recurso, solo la UI ocultaba botones. |
| [F-002](F-002.md) | 2026-12-21 | Primera ola de agentes en paralelo: 4 worktrees simultáneos, reglas de workers, navegador único, tope de 10 min. |
| [F-003](F-003.md) | 2026-12-22 | Adaptación de entorno-agentes a OpenCode: AGENTS.md, hook de Python vía plugin V2, subagente revisor, cierre obligatorio. |
| [F-004](F-004.md) | 2026-12-22 | Prisma schema, cliente y seed para PostgreSQL: 14 modelos, 8 enums, seed con 8 usuarios, 6 categorías, 24 productos, 10 mesas. |
| [F-005](F-005.md) | 2026-12-23 | Autenticación JWT + RBAC: 5 endpoints de auth, middleware, factory `requirePermiso`, 5 roles con permisos granulares. |
| [F-006](F-006.md) | 2026-12-23 | CRUD completo de Mesas (API): POST, PUT, PATCH /estado, DELETE con validación Zod, autenticación y RBAC. |
| [F-007](F-007.md) | 2026-12-24 | CRUD Catálogo (Categorías y Productos): 5 endpoints categorías, 6 productos, filtros (`categoriaId`, `disponible`, `q`). |
| [F-008](F-008.md) | 2026-12-25 | CRUD Pedidos + Líneas + Vista Cocina: 8 endpoints, transiciones validadas, vista cocina por rol, totales automáticos. |
| [F-009](F-009.md) | 2026-12-26 | Pagos, Facturación y Cierre de Mesa: 4 endpoints, métodos efectivo/tarjeta/transferencia/mixto, factura con IVA, cierre atómico. |
| [F-010](F-010.md) | 2026-12-26 | Frontend Auth + Layout + Login: AuthProvider, JWT en localStorage, auto-refresh, interceptor 401, header dinámico, RBAC client-side. |
| [F-011](F-011.md) | 2026-12-27 | Frontend Mesas UI: página `/mesas` con grid visual, modal create/edit, cambio de estado inline, actualizaciones optimistas. |
| [F-012](F-012.md) | 2026-12-27 | Frontend Catálogo UI: página `/catalogo` con pestañas, modales, filtros, búsqueda, componentes reutilizables. |
| [F-013](F-013.md) | 2026-12-28 | Frontend Pedidos UI: página `/pedidos` con 4 vistas (lista, detalle, crear, cocina), CRUD de líneas, transiciones válidas, RBAC. |
| [F-014](F-014.md) | 2026-12-27 | El hook de bloqueos bloquea de verdad, entrega por merge local a `Hd_dev` y cierre obligatorio. |
| [F-014b](F-014b.md) | 2026-12-27 | El push de `Hd_dev` no puede comprobar el cierre si va encadenado a un merge: el hook lo bloquea. |
| [F-015](F-015.md) | 2026-12-27 | Un worktree preparado debe poder correr `typecheck` sin pasos manuales. |
| [F-016](F-016.md) | 2026-12-28 | Prueba de punta a punta del harness: comentario de verificación en `scripts/revisar-contexto.mjs`. |
| [F-017](F-017.md) | 2026-12-30 | Permitir ramas de Orca para trabajar y commitear: `agente/*`, `feature/*` y `<usuario>/<nombre>` en `AGENTS.md`, regla `docs/reglas/ramas.md`. |
| [F-018](F-018.md) | 2026-12-30 | Timeout y ejecución correcta del job `hook-y-topes` en CI: `timeout-minutes: 10`, `node` en lugar de `bash` para `.mjs`, `timeout=60` en pruebas del hook. |
| [F-019](F-019.md) | 2026-12-30 | Conectar `/pagos` a endpoints de pagos, facturación y cierre atómico de mesa: página `/pagos`, funciones de API, datos demo, regla `docs/reglas/pagos.md`. |
