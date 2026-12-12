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
