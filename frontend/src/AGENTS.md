\# Reglas de Frontend

&gt; Justificación: \[F-010\](../../docs/historia/[F-010.md](http://F-010.md)), \[F-011\](../../docs/historia/[F-011.md](http://F-011.md)), \[F-012\](../../docs/historia/[F-012.md](http://F-012.md)), \[F-013\](../../docs/historia/[F-013.md](http://F-013.md)), \[F-019\](../../docs/historia/[F-019.md](http://F-019.md)), \[F-022\](../../docs/historia/[F-022.md](http://F-022.md))

\## Autenticación y sesión (F-010)

- **AuthProvider en root layout**: toda la app se envuelve en `<AuthProvider>` para acceso global a `useAuth()`.

- **Tokens en localStorage**: Access (8h) + Refresh (7d); simple para el MVP, con migración a cookies httpOnly en la fase 2.

- **Auto-refresh silencioso**: al montar la app, si el access expira en menos de 60 s, se refresca antes de que falle.

- **Interceptor 401 centralizado**: `authenticatedFetch` maneja 401 → refresh → retry automático; si falla, logout y redirección a `/login`.

- **Login standalone**: `/login` es pública; las rutas privadas se protegen con `useAuth()` o con middleware (futuro).

- **Suspense en login**: `loading.tsx` evita el error de `useSearchParams` en el build estático.

- **Header dinámico**: usuario y rol reales desde `useAuth()`; el logout limpia localStorage y navega a `/login`.

- **RBAC client-side**: `hasPermission(user, permiso)` replica `PERMISOS` de `@plato/shared` para la UI condicional.

- **Componentes client-only**: las páginas que usan `useAuth()` o `localStorage` marcan `"use client"`.

\## Patrones comunes de pantalla (F-011, F-012, F-013)

Valen para `/mesas`, `/catalogo` y `/pedidos`; no se repiten en cada pantalla.

- **Una página por dominio**, separada del dashboard, para una gestión enfocada.

- **Modal unificado create/edit**: un solo componente por entidad (`MesaModal`, `PedidoModal`, etc.), con validación reactiva.

- **Actualizaciones optimistas**: la UI refleja el cambio antes de la respuesta del servidor; rollback si falla.

- **Enums, etiquetas y transiciones desde `@plato/shared`** (`MESA_ESTADOS`, `mesaEstadoLabels`, `PEDIDO_ESTADOS`, `DETALLE_PEDIDO_ESTADOS`, `esTransicionValida()`): single source of truth, nunca se redefinen en la UI.

- **RBAC granular**: `canWrite = hasPermission(user, "<dominio>:write")` (`mesas:write`, `productos:write`, `pedidos:write`) controla botones, campos, dropdowns y visibilidad.

- **Cargas con skeletons**: placeholders animados en grids y tablas, no un spinner global.

- **Errores de API en un banner superior** con botón de cerrar; nunca `alert()`.

- **Acciones destructivas con `window.confirm()`** (eliminar mesas, productos, categorías o líneas de pedido).

- **Estado con tipado estricto**: `useState<Mesa[]>` y union types `CreateMesaInput | UpdateMesaInput` en los modales.

- **Fallback demo**: si la API falla, la UI muestra datos de `demo-data.ts` (por ejemplo `demoPedidos`) con el aviso "La API no está disponible: se muestran datos de demostración", sin emojis. Es comportamiento esperado, no un bug.

\## Mesas (F-011)

- **Card interactiva**: click abre la edición; el dropdown de estado hace PATCH inmediato; el botón eliminar pide confirmación.

\## Catálogo (F-012)

- **Pestañas** en `/catalogo`: Categorías y Productos.

- **Validación**: nombre requerido, precio >= 0 y categoría requerida.

- **Filtros en productos**: categoría (select), disponibilidad (select) y búsqueda de texto.

- **Componentes reutilizables**: `EditDeleteButtons` y `AvailabilityBadge` concentran la lógica común.

- **Toggle de disponibilidad**: el badge es clickable y activa o desactiva productos y categorías.

\## Pagos (F-017)

- **Una página por dominio**: `/pagos` separada del dashboard, para cobro y facturación enfocada.
- **RBAC granular**: `canWritePagos = hasPermission(user, "pagos:write")` controla registrar pagos y cierre de mesa; `canWriteFacturas = hasPermission(user, "facturas:write")` controla generar facturas. CAJERO y GERENTE tienen ambos; COCINA y MESERO no.
- **Tres acciones**: registrar pago (método, monto, propina, referencia, desglose mixto), generar factura (cliente opcional), cierre atómico de mesa (pagar + facturar + liberar en uno).
- **Cierre atómico**: el botón "Cerrar mesa" solo aparece cuando el usuario tiene ambos permisos (`pagos:write` y `facturas:write`).
- **Actualizaciones optimistas**: tras registrar pago, factura o cierre, la lista de pedidos pendientes se recarga y el modal se cierra.
- **Errores en banner superior**: nunca `alert()`.
- **Fallback demo**: si la API falla, la UI muestra datos de `demo-data.ts` con el aviso "La API no está disponible: se muestran datos de demostración".

\## Caja y Turnos (F-022)

- **Una página por dominio**: `/caja` separada del dashboard, para apertura, cierre y arqueo de caja.
- **RBAC granular**: `canWriteCajas = hasPermission(user, "cajas:write")` controla abrir y cerrar caja; `canReadCajas = hasPermission(user, "cajas:read")` controla ver listado y detalle. CAJERO y GERENTE tienen ambos; MESERO y COCINA no tienen acceso a caja.
- **Una caja abierta por usuario**: no se puede abrir una caja nueva si el usuario ya tiene una abierta.
- **Cierre atómico**: al cerrar, se calcula diferencia (monto final - inicial) y se registra movimiento de cierre automático.
- **Movimientos y arqueo**: cada caja tiene lista de movimientos (apertura, cierre) y arqueo con ventas, pagos, anulaciones y descuentos del período.
- **Actualizaciones optimistas**: tras abrir o cerrar, la lista de cajas se recarga y el modal se cierra.
- **Errores en banner superior**: nunca `alert()`.
- **Fallback demo**: si la API falla, la UI muestra aviso "La API no está disponible: se muestran datos de demostración".

\## Pedidos (F-013)

- **Cuatro vistas**: `/pedidos` usa el estado `view` (`"list" | "detail" | "create" | "cocina"`) para no recargar la página.

- **PedidoModal**: selector de mesa, grid de productos, detalle con +/- cantidad, notas y total calculado en cliente.

- **Vista cocina**: el botón "Vista Cocina" filtra pedidos pendiente/en_preparacion y muestra solo las líneas no entregadas ni anuladas, con dropdown de estado por línea. `canViewCocina` requiere rol COCINA, ADMIN o GERENTE.

- **Transiciones validadas en cliente**: los dropdowns de estado solo ofrecen las que permite `esTransicionValida()`.

- **Filtros**: estado, mesa, búsqueda de texto y rango de fechas (inputs date).

- **Tipos extendidos locales**: `PedidoAPI`, `DetallePedidoAPI` y `ProductoAPI` extienden los tipos de `@plato/shared` con lo que devuelve el backend (`mesa`, `mesero`, `total`, `subtotal`, `producto.precio`, `activo`) sin modificar shared.