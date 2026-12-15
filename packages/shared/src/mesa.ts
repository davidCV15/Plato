import { z } from "zod";

/** Estados posibles de una mesa dentro del salón. */
export const MESA_ESTADOS = [
  "libre",
  "ocupada",
  "por_cobrar",
  "reservada",
  "fuera_de_servicio",
] as const;

export const mesaEstadoSchema = z.enum(MESA_ESTADOS);

export type MesaEstado = (typeof MESA_ESTADOS)[number];

/** Estado de una mesa con su etiqueta legible para la interfaz. */
export const mesaEstadoLabels: Record<MesaEstado, string> = {
  libre: "Libre",
  ocupada: "Ocupada",
  por_cobrar: "Por cobrar",
  reservada: "Reservada",
  fuera_de_servicio: "Fuera de servicio",
};

export const mesaSchema = z.object({
  id: z.string().min(1),
  numero: z.number().int().positive(),
  capacidad: z.number().int().positive(),
  zona: z.string().min(1),
  estado: mesaEstadoSchema,
  mesero: z.string().min(1).nullable().default(null),
});

export type Mesa = z.infer<typeof mesaSchema>;

/** Schema para crear una mesa (sin id, lo genera la BD). */
export const createMesaSchema = z.object({
  numero: z.number().int().positive(),
  capacidad: z.number().int().positive().max(20),
  zona: z.string().min(1).max(50),
  estado: mesaEstadoSchema.default("libre"),
  meseroId: z.string().cuid().optional().nullable(),
});

export type CreateMesaInput = z.infer<typeof createMesaSchema>;

/** Schema para actualizar una mesa (todos opcionales). */
export const updateMesaSchema = z.object({
  numero: z.number().int().positive().optional(),
  capacidad: z.number().int().positive().max(20).optional(),
  zona: z.string().min(1).max(50).optional(),
  estado: mesaEstadoSchema.optional(),
  meseroId: z.string().cuid().optional().nullable(),
});

export type UpdateMesaInput = z.infer<typeof updateMesaSchema>;
