import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso } from "../middleware/auth";
import {
  mesaEstadoSchema,
  createMesaSchema,
  updateMesaSchema,
  CreateMesaInput,
  UpdateMesaInput,
} from "@plato/shared";

export const mesasRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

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

function mapEstadoSharedToPrisma(estado: string): "LIBRE" | "OCUPADA" | "POR_COBRAR" | "RESERVADA" | "FUERA_DE_SERVICIO" {
  const map: Record<string, "LIBRE" | "OCUPADA" | "POR_COBRAR" | "RESERVADA" | "FUERA_DE_SERVICIO"> = {
    libre: "LIBRE",
    ocupada: "OCUPADA",
    por_cobrar: "POR_COBRAR",
    reservada: "RESERVADA",
    fuera_de_servicio: "FUERA_DE_SERVICIO",
  };
  return map[estado] ?? "LIBRE";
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

/** GET /api/v1/mesas - Listar mesas (público para demo, en producción authMiddleware) */
mesasRouter.get("/", async (req, res) => {
  const estado = mesaEstadoSchema.optional().safeParse(req.query.estado);

  if (!estado.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "El filtro 'estado' no es válido.", estado.error.issues);
  }

  const where = estado.data
    ? { estado: mapEstadoSharedToPrisma(estado.data) }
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

/** GET /api/v1/mesas/:id - Obtener mesa por ID */
mesasRouter.get("/:id", async (req, res) => {
  const id = getIdParam(req);
  const mesa = await prisma.mesa.findUnique({
    where: { id },
    include: { mesero: { select: { nombre: true } } },
  });

  if (!mesa) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${id}'.`);
  }

  res.json({ data: mapMesa(mesa) });
});

/** POST /api/v1/mesas - Crear mesa (requiere mesas:write) */
mesasRouter.post("/", authMiddleware, requirePermiso("mesas:write"), async (req, res) => {
  const parsed = createMesaSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de mesa inválidos.", parsed.error.issues);
  }

  const data: CreateMesaInput = parsed.data;

  // Verificar número único
  const existing = await prisma.mesa.findUnique({ where: { numero: data.numero } });
  if (existing) {
    throw new HttpError(409, "MESA_NUMERO_EXISTS", `Ya existe una mesa con número ${data.numero}.`);
  }

  // Verificar mesero si se proporciona
  if (data.meseroId) {
    const mesero = await prisma.usuario.findUnique({
      where: { id: data.meseroId },
      select: { id: true, rol: true },
    });
    if (!mesero || mesero.rol !== "MESERO") {
      throw new HttpError(400, "INVALID_MESERO", "El mesero asignado no existe o no tiene rol MESERO.");
    }
  }

  const mesa = await prisma.mesa.create({
    data: {
      numero: data.numero,
      capacidad: data.capacidad,
      zona: data.zona,
      estado: mapEstadoSharedToPrisma(data.estado),
      meseroId: data.meseroId ?? null,
    },
    include: { mesero: { select: { nombre: true } } },
  });

  res.status(201).json({ data: mapMesa(mesa) });
});

/** PUT /api/v1/mesas/:id - Actualizar mesa (requiere mesas:write) */
mesasRouter.put("/:id", authMiddleware, requirePermiso("mesas:write"), async (req, res) => {
  const id = getIdParam(req);
  const parsed = updateMesaSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de actualización inválidos.", parsed.error.issues);
  }

  const data: UpdateMesaInput = parsed.data;

  // Verificar que la mesa existe
  const existing = await prisma.mesa.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${id}'.`);
  }

  // Verificar número único si se cambia
  if (data.numero !== undefined && data.numero !== existing.numero) {
    const conflict = await prisma.mesa.findUnique({ where: { numero: data.numero } });
    if (conflict) {
      throw new HttpError(409, "MESA_NUMERO_EXISTS", `Ya existe una mesa con número ${data.numero}.`);
    }
  }

  // Verificar mesero si se proporciona
  if (data.meseroId !== undefined && data.meseroId !== null) {
    const mesero = await prisma.usuario.findUnique({
      where: { id: data.meseroId },
      select: { id: true, rol: true },
    });
    if (!mesero || mesero.rol !== "MESERO") {
      throw new HttpError(400, "INVALID_MESERO", "El mesero asignado no existe o no tiene rol MESERO.");
    }
  }

  const updateData: any = {};
  if (data.numero !== undefined) updateData.numero = data.numero;
  if (data.capacidad !== undefined) updateData.capacidad = data.capacidad;
  if (data.zona !== undefined) updateData.zona = data.zona;
  if (data.estado !== undefined) updateData.estado = mapEstadoSharedToPrisma(data.estado);
  if (data.meseroId !== undefined) updateData.meseroId = data.meseroId;

  const mesa = await prisma.mesa.update({
    where: { id },
    data: updateData,
    include: { mesero: { select: { nombre: true } } },
  });

  res.json({ data: mapMesa(mesa) });
});

/** PATCH /api/v1/mesas/:id/estado - Cambiar solo el estado (requiere mesas:write) */
mesasRouter.patch("/:id/estado", authMiddleware, requirePermiso("mesas:write"), async (req, res) => {
  const id = getIdParam(req);
  const estadoParse = mesaEstadoSchema.safeParse(req.body.estado);

  if (!estadoParse.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Estado inválido.", estadoParse.error.issues);
  }

  const existing = await prisma.mesa.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${id}'.`);
  }

  const mesa = await prisma.mesa.update({
    where: { id },
    data: { estado: mapEstadoSharedToPrisma(estadoParse.data) },
    include: { mesero: { select: { nombre: true } } },
  });

  res.json({ data: mapMesa(mesa) });
});

/** DELETE /api/v1/mesas/:id - Eliminar mesa (requiere mesas:write) */
mesasRouter.delete("/:id", authMiddleware, requirePermiso("mesas:write"), async (req, res) => {
  const id = getIdParam(req);
  const existing = await prisma.mesa.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "MESA_NOT_FOUND", `No existe la mesa '${id}'.`);
  }

  // Verificar que no tenga pedidos activos
  const pedidosActivos = await prisma.pedido.count({
    where: {
      mesaId: id,
      estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"] },
    },
  });

  if (pedidosActivos > 0) {
    throw new HttpError(409, "MESA_HAS_ACTIVE_ORDERS", "No se puede eliminar una mesa con pedidos activos.");
  }

  await prisma.mesa.delete({ where: { id } });

  res.status(204).send();
});