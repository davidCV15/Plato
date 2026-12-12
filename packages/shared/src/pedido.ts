import { z } from "zod";

/** Estados del ciclo de vida de un pedido. */
export const PEDIDO_ESTADOS = [
  "pendiente",
  "en_preparacion",
  "listo",
  "entregado",
  "cobrado",
  "anulado",
] as const;

export const pedidoEstadoSchema = z.enum(PEDIDO_ESTADOS);

export type PedidoEstado = (typeof PEDIDO_ESTADOS)[number];

export const pedidoEstadoLabels: Record<PedidoEstado, string> = {
  pendiente: "Pendiente",
  en_preparacion: "En preparación",
  listo: "Listo",
  entregado: "Entregado",
  cobrado: "Cobrado",
  anulado: "Anulado",
};

/** Estados de detalle de pedido (línea). */
export const DETALLE_PEDIDO_ESTADOS = [
  "pendiente",
  "en_preparacion",
  "listo",
  "entregado",
  "anulado",
] as const;

export const detallePedidoEstadoSchema = z.enum(DETALLE_PEDIDO_ESTADOS);

export type DetallePedidoEstado = (typeof DETALLE_PEDIDO_ESTADOS)[number];

export const detallePedidoEstadoLabels: Record<DetallePedidoEstado, string> = {
  pendiente: "Pendiente",
  en_preparacion: "En preparación",
  listo: "Listo",
  entregado: "Entregado",
  anulado: "Anulado",
};

export const detallePedidoSchema = z.object({
  id: z.string().min(1),
  productoId: z.string().min(1),
  nombre: z.string().min(1),
  cantidad: z.number().int().positive(),
  precioUnitario: z.number().nonnegative(),
  notas: z.string().max(300).nullable().default(null),
  estado: detallePedidoEstadoSchema.default("pendiente"),
});

export type DetallePedido = z.infer<typeof detallePedidoSchema>;

export const pedidoSchema = z.object({
  id: z.string().min(1),
  mesaId: z.string().min(1),
  mesero: z.string().min(1),
  estado: pedidoEstadoSchema,
  abiertoEn: z.iso.datetime(),
  cerradoEn: z.iso.datetime().nullable().default(null),
  detalles: z.array(detallePedidoSchema),
});

export type Pedido = z.infer<typeof pedidoSchema>;

// ============================================
// SCHEMAS PARA CREAR/ACTUALIZAR
// ============================================

/** Schema para crear un detalle de pedido (línea). */
export const createDetallePedidoSchema = z.object({
  productoId: z.string().cuid(),
  cantidad: z.number().int().positive().max(50),
  notas: z.string().max(300).optional().nullable(),
});

export type CreateDetallePedidoInput = z.infer<typeof createDetallePedidoSchema>;

/** Schema para actualizar un detalle de pedido. */
export const updateDetallePedidoSchema = z.object({
  cantidad: z.number().int().positive().max(50).optional(),
  notas: z.string().max(300).optional().nullable(),
  estado: detallePedidoEstadoSchema.optional(),
});

export type UpdateDetallePedidoInput = z.infer<typeof updateDetallePedidoSchema>;

/** Schema para crear un pedido. */
export const createPedidoSchema = z.object({
  mesaId: z.string().cuid(),
  detalles: z.array(createDetallePedidoSchema).min(1, "Debe tener al menos un producto"),
  notas: z.string().max(500).optional().nullable(),
});

export type CreatePedidoInput = z.infer<typeof createPedidoSchema>;

/** Schema para actualizar un pedido (estado, notas). */
export const updatePedidoSchema = z.object({
  estado: pedidoEstadoSchema.optional(),
  notas: z.string().max(500).optional().nullable(),
});

export type UpdatePedidoInput = z.infer<typeof updatePedidoSchema>;

/** Transiciones de estado válidas para pedidos. */
export const PEDIDO_TRANSICIONES: Record<PedidoEstado, PedidoEstado[]> = {
  pendiente: ["en_preparacion", "anulado"],
  en_preparacion: ["listo", "anulado"],
  listo: ["entregado", "anulado"],
  entregado: ["cobrado", "anulado"],
  cobrado: [], // estado final
  anulado: [], // estado final
};

/** Transiciones de estado válidas para detalles. */
export const DETALLE_TRANSICIONES: Record<DetallePedidoEstado, DetallePedidoEstado[]> = {
  pendiente: ["en_preparacion", "anulado"],
  en_preparacion: ["listo", "anulado"],
  listo: ["entregado", "anulado"],
  entregado: [], // estado final
  anulado: [], // estado final
};

/** Verifica si una transición de estado es válida. */
export function esTransicionValida(
  estadoActual: PedidoEstado | DetallePedidoEstado,
  nuevoEstado: PedidoEstado | DetallePedidoEstado,
  esDetalle: boolean = false
): boolean {
  const transiciones = esDetalle ? DETALLE_TRANSICIONES : PEDIDO_TRANSICIONES;
  const permitidos = transiciones[estadoActual as keyof typeof transiciones];
  return permitidos?.includes(nuevoEstado as any) ?? false;
}
