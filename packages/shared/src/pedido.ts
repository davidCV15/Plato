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

export const detallePedidoSchema = z.object({
  id: z.string().min(1),
  productoId: z.string().min(1),
  nombre: z.string().min(1),
  cantidad: z.number().int().positive(),
  precioUnitario: z.number().nonnegative(),
  notas: z.string().max(300).nullable().default(null),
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
