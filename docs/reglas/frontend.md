---
paths:
  - "frontend/src/**"
---

# Reglas de Frontend

> Justificación: [F-010](docs/historia/F-010.md), [F-011](docs/historia/F-011.md), [F-012](docs/historia/F-012.md), [F-013](docs/historia/F-013.md)

- **AuthProvider en root layout**: Toute la app se envuelve en `<AuthProvider>` para acceso global a `useAuth()`.
- **Tokens en localStorage**: Access (8h) + Refresh (7d) — simple para MVP; migración a httpOnly cookies en fase 2.
- **Auto-refresh silencioso**: Al montar app, si access expira en <60s, refresca antes de que falle.
- **Interceptor 401 centralizado**: `authenticatedFetch` maneja 401 → refresh → retry automático; fallo = logout + redirect `/login`.
- **Login page standalone**: `/login` es página pública; rutas privadas se protegen con `useAuth()` o middleware futuro.
- **Header dinámico**: Usuario/rol real desde `useAuth()`; logout limpia localStorage y navega a `/login`.
- **RBAC client-side**: `hasPermission(user, permiso)` replica `PERMISOS` de `@plato/shared` para UI condicional.
- **Fallback demo**: Si API falla, UI muestra datos de `demo-data.ts` con badge "datos de demostración".
- **Suspense en login**: `loading.tsx` evita error de `useSearchParams` en build estático.
- **Componentes client-only**: Páginas que usan `useAuth()` o `localStorage` marcan `"use client"`.

## Mesas UI (F-011)

- **Página dedicada por dominio**: `/mesas` separada del dashboard para gestión enfocada.
- **Modal unificado create/edit**: Un solo componente `MesaModal` para crear y editar, con validación reactiva.
- **Card interactiva**: Click → editar; dropdown estado → cambio inmediato (PATCH); botón eliminar → confirmación nativa.
- **Actualizaciones optimistas**: UI refleja cambios antes de respuesta servidor; rollback implícito si falla.
- **Enums de shared en UI**: Dropdowns usan `MESA_ESTADOS` y `mesaEstadoLabels` de `@plato/shared` — single source of truth.
- **RBAC granular en componentes**: `canWrite = hasPermission(user, "mesas:write")` controla botones, campos, dropdowns, visibilidad.
- **Loading skeletons**: Grid muestra placeholders animados mientras carga (mejor UX que spinner global).
- **Toast de errores**: Banner superior con botón cerrar para errores de API (no alert()).
- **Confirmación nativa**: `window.confirm()` para acciones destructivas (eliminar).
- **Tipado estricto en estado**: `useState<Mesa[]>`, union types `CreateMesaInput | UpdateMesaInput` en modales.

## Catálogo UI (F-012)

- **Página con pestañas**: `/catalogo` separa Categorías y Productos para UX enfocada.
- **Modales unificados create/edit**: Un solo componente por entidad, validación reactiva (nombre requerido, precio ≥0, categoría requerida).
- **Filtros en productos**: Categoría (select), disponibilidad (select), búsqueda texto (input).
- **Componentes reutilizables**: `EditDeleteButtons`, `AvailabilityBadge` extraen lógica común.
- **Actualizaciones optimistas**: UI refleja cambios antes de respuesta servidor; rollback si falla.
- **Enums de shared en UI**: Selects usan enums de `@plato/shared` — single source of truth.
- **RBAC granular**: `canWrite = hasPermission(user, "productos:write")` controla botones, campos, visibilidad.
- **Loading skeletons**: Grid muestra placeholders animados mientras carga.
- **Toast de errores**: Banner superior con botón cerrar (no alert()).
- **Confirmación nativa**: `window.confirm()` para eliminar.
- **Toggle disponibilidad**: Badge clickable para activar/desactivar productos y categorías.

## Pedidos UI (F-013)

- **Página con 4 vistas**: `/pedidos` usa estado `view` ("list" | "detail" | "create" | "cocina") para UX enfocada sin recargas.
- **Modal unificado create/edit**: Un solo componente `PedidoModal` para crear y editar, con selector de mesa, grid de productos, detalle con +/- cantidad, notas, y total calculado en cliente.
- **Vista cocina dedicada**: Botón "Vista Cocina" filtra pedidos pendiente/en_preparacion y muestra solo líneas no entregadas/anuladas con dropdown de estado por línea.
- **Transiciones de estado validadas en cliente**: Dropdowns de estado usan `esTransicionValida()` de `@plato/shared` — solo muestran transiciones permitidas.
- **Actualizaciones optimistas**: UI refleja cambios antes de respuesta servidor; rollback implícito si falla.
- **Enums de shared en UI**: Selects de estado usan `PEDIDO_ESTADOS`, `DETALLE_PEDIDO_ESTADOS` y labels de `@plato/shared` — single source of truth.
- **RBAC granular**: `canWrite = hasPermission(user, "pedidos:write")` controla botones, dropdowns, modales, visibilidad; `canViewCocina` requiere rol COCINA/ADMIN/GERENTE.
- **Loading skeletons**: Tablas y grids muestran placeholders animados mientras carga.
- **Toast de errores**: Banner superior con botón cerrar (no alert()).
- **Confirmación nativa**: `window.confirm()` para eliminar líneas.
- **Filtros funcionales**: Estado (select), mesa (select), búsqueda texto, rango fechas (inputs date).
- **Fallback demo**: Si API falla, UI muestra `demoPedidos` con badge "⚠️ datos de demostración" — comportamiento esperado.
- **Tipos extendidos locales**: `PedidoAPI`, `DetallePedidoAPI`, `ProductoAPI` extienden tipos de `@plato/shared` para incluir campos que devuelve el backend (`mesa`, `mesero`, `total`, `subtotal`, `producto.precio`, `activo`) sin modificar shared.