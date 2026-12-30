import { z } from "zod";

/** Tipos de movimiento de caja. */
export const TIPO_MOVIMIENTO_CAJA = [
  "APERTURA",
  "CIERRE",
  "VENTA",
  "PAGO",
  "ANULACION",
  "DESCUENTO",
  "CORTE",
  "DIFERENCIA",
] as const;

export const tipoMovimientoCajaSchema = z.enum(TIPO_MOVIMIENTO_CAJA);

export type TipoMovimientoCaja = (typeof TIPO_MOVIMIENTO_CAJA)[number];

export const tipoMovimientoCajaLabels: Record<TipoMovimientoCaja, string> = {
  APERTURA: "Apertura",
  CIERRE: "Cierre",
  VENTA: "Venta",
  PAGO: "Pago",
  ANULACION: "Anulación",
  DESCUENTO: "Descuento",
  CORTE: "Corte",
  DIFERENCIA: "Diferencia",
};

/** Estados de caja. */
export const ESTADO_CAJA = ["ABIERTA", "CERRADA"] as const;

export const estadoCajaSchema = z.enum(ESTADO_CAJA);

export type EstadoCaja = (typeof ESTADO_CAJA)[number];

export const estadoCajaLabels: Record<EstadoCaja, string> = {
  ABIERTA: "Abierta",
  CERRADA: "Cerrada",
};

/** Schema para abrir una caja. */
export const abrirCajaSchema = z.object({
  montoInicial: z.number().nonnegative().max(999999.99),
  notas: z.string().max(500).optional().nullable(),
});

export type AbrirCajaInput = z.infer<typeof abrirCajaSchema>;

/** Schema para cerrar una caja. */
export const cerrarCajaSchema = z.object({
  montoFinal: z.number().nonnegative().max(999999.99),
  notas: z.string().max(500).optional().nullable(),
});

export type CerrarCajaInput = z.infer<typeof cerrarCajaSchema>;

/** Caja. */
export const cajaSchema = z.object({
  id: z.string().min(1),
  usuarioId: z.string().min(1),
  apertura: z.iso.datetime(),
  cierre: z.iso.datetime().nullable(),
  montoInicial: z.number().nonnegative(),
  montoFinal: z.number().nonnegative().nullable(),
  diferencia: z.number().nullable(),
  estado: estadoCajaSchema,
  notas: z.string().nullable(),
});

export type Caja = z.infer<typeof cajaSchema>;

/** Movimiento de caja. */
export const movimientoCajaSchema = z.object({
  id: z.string().min(1),
  cajaId: z.string().min(1),
  tipo: tipoMovimientoCajaSchema,
  monto: z.number().nonnegative(),
  descripcion: z.string().nullable(),
  referenciaId: z.string().nullable(),
  creadoEn: z.iso.datetime(),
  creadoPorId: z.string().min(1),
  creadoPor: z.string().min(1),
});

export type MovimientoCaja = z.infer<typeof movimientoCajaSchema>;

/** Resultado de arqueo de caja. */
export const arqueoCajaSchema = z.object({
  cajaId: z.string().min(1),
  montoInicial: z.number().nonnegative(),
  montoFinal: z.number().nonnegative(),
  diferencia: z.number(),
  totalVentas: z.number().nonnegative(),
  totalPagos: z.number().nonnegative(),
  totalAnulaciones: z.number().nonnegative(),
  totalDescuentos: z.number().nonnegative(),
  cantidadMovimientos: z.number().int().nonnegative(),
});

export type ArqueoCaja = z.infer<typeof arqueoCajaSchema>;
