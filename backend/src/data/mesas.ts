import type { Mesa } from "@plato/shared";

/**
 * Datos temporales en memoria para poder trabajar la interfaz mientras
 * se implementa la capa de persistencia (PostgreSQL + Prisma).
 */
export const mesas: Mesa[] = [
  { id: "mesa-1", numero: 1, capacidad: 2, zona: "Salón", estado: "ocupada", mesero: "Laura" },
  { id: "mesa-2", numero: 2, capacidad: 4, zona: "Salón", estado: "libre", mesero: null },
  { id: "mesa-3", numero: 3, capacidad: 4, zona: "Salón", estado: "por_cobrar", mesero: "Andrés" },
  { id: "mesa-4", numero: 4, capacidad: 6, zona: "Terraza", estado: "reservada", mesero: null },
  { id: "mesa-5", numero: 5, capacidad: 2, zona: "Terraza", estado: "ocupada", mesero: "Laura" },
  { id: "mesa-6", numero: 6, capacidad: 8, zona: "Salón", estado: "libre", mesero: null },
  { id: "mesa-7", numero: 7, capacidad: 4, zona: "Barra", estado: "ocupada", mesero: "Camila" },
  { id: "mesa-8", numero: 8, capacidad: 2, zona: "Barra", estado: "libre", mesero: null },
  {
    id: "mesa-9",
    numero: 9,
    capacidad: 6,
    zona: "Terraza",
    estado: "por_cobrar",
    mesero: "Andrés",
  },
  {
    id: "mesa-10",
    numero: 10,
    capacidad: 4,
    zona: "Salón",
    estado: "fuera_de_servicio",
    mesero: null,
  },
];
