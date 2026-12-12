import { Router } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { mesaEstadoSchema } from "@plato/shared";

export const mesasRouter = Router();

function mapEstadoPrismaToShared(estado: string): "libre" | "ocupada" | "por_cobrar" | "reservada" | "fuera_de_servicio" {
  const map: Record<string, "libre" | "ocupada" | "por_cobrar" | "reservada" | "fuera_de_servicio"> = {
    LIBRE: "libre",
    OCUPADA: "ocupada",
    POR_COBRAR: "por_cobrar",
    RESERVADA: "reservada",
    FUERA_DE_SERVICIO: "fuera_de_servicio",
  };
  return map[estado] ?? "libre";
}

function mapMesa(m: {
  id: string;
  numero: number;
  capacidad: number;
  zona: string;
  estado: string;
  meseroId: string | null;
  mesero: { nombre: string } | null;
}) {
  return {
    id: m.id,
    numero: m.numero,
    capacidad: m.capacidad,
    zona: m.zona,
    estado: mapEstadoPrismaToShared(m.estado),
    mesero: m.mesero?.nombre ?? null,
  };
}

mesasRouter.get("/", async (req, res) => {
  const estado = mesaEstadoSchema.optional().safeParse(req.query.estado);

  if (!estado.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "El filtro 'estado' no es válido.", estado.error.issues);
  }

  const where = estado.data
    ? { estado: estado.data.toUpperCase().replace(/_/g, "_") as any }
    : {};

  const mesas = await prisma.mesa.findMany({
    where,
    include: { mesero: { select: { nombre: true } } },
    orderBy: { numero: "asc" },
  });

  res.json({
    data: mesas.map(mapMesa),
    meta: { total: mesas.length, source: "database" },
  });
});

mesasRouter.get("/:id", async (req, res) => {
  const mesa = await prisma.mesa.findUnique({
    where: { id: req.params.id },
    include: { mesero: { select: { nombre: true } } },
  });

  if (!mesa) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${req.params.id}'.`);
  }

  res.json({ data: mapMesa(mesa) });
});