import { z } from "zod";

/** Métodos de pago disponibles. */
export const METODOS_PAGO = [
  "efectivo",
  "tarjeta",
  "transferencia",
  "mixto",
] as const;

export const metodoPagoSchema = z.enum(METODOS_PAGO);

export type MetodoPago = (typeof METODOS_PAGO)[number];

export const metodoPagoLabels: Record<MetodoPago, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  mixto: "Mixto",
};

/** Schema para crear un pago. */
export const createPagoSchema = z.object({
  pedidoId: z.string().cuid(),
  metodo: metodoPagoSchema,
  monto: z.number().positive().max(999999.99),
  propina: z.number().nonnegative().max(999999.99).default(0),
  referencia: z.string().max(100).optional().nullable(),
  // Para pagos mixtos: desglose por método
  desglose: z
    .array(
      z.object({
        metodo: metodoPagoSchema,
        monto: z.number().positive(),
      })
    )
    .optional(),
});

export type CreatePagoInput = z.infer<typeof createPagoSchema>;

/** Respuesta de pago. */
export const pagoSchema = z.object({
  id: z.string().min(1),
  pedidoId: z.string().min(1),
  metodo: metodoPagoSchema,
  monto: z.number().nonnegative(),
  propina: z.number().nonnegative(),
  referencia: z.string().nullable().default(null),
  cajeroId: z.string().min(1),
  cajero: z.string().min(1),
  creadoEn: z.iso.datetime(),
});

export type Pago = z.infer<typeof pagoSchema>;

// ============================================
// FACTURACIÓN
// ============================================

/** Schema para crear una factura. */
export const createFacturaSchema = z.object({
  pedidoId: z.string().cuid(),
  clienteNombre: z.string().max(100).optional().nullable(),
  clienteRuc: z.string().max(20).optional().nullable(),
});

export type CreateFacturaInput = z.infer<typeof createFacturaSchema>;

/** Factura generada. */
export const facturaSchema = z.object({
  id: z.string().min(1),
  numero: z.string().min(1),
  pedidoId: z.string().min(1),
  subtotal: z.number().nonnegative(),
  impuestos: z.number().nonnegative(),
  total: z.number().nonnegative(),
  clienteNombre: z.string().nullable().default(null),
  clienteRuc: z.string().nullable().default(null),
  creadoEn: z.iso.datetime(),
});

export type Factura = z.infer<typeof facturaSchema>;

// ============================================
// CIERRE DE MESA
// ============================================

/** Resultado de cierre de mesa. */
export const cierreMesaSchema = z.object({
  mesaId: z.string().min(1),
  mesaNumero: z.number().int(),
  pedidoId: z.string().min(1),
  total: z.number().nonnegative(),
  pagos: z.array(pagoSchema),
  factura: facturaSchema.optional(),
  cerradoEn: z.iso.datetime(),
});

export type CierreMesa = z.infer<typeof cierreMesaSchema>;