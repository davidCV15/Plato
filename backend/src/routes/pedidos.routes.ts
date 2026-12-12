import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso, requireRol } from "../middleware/auth";
import {
  pedidoEstadoSchema,
  detallePedidoEstadoSchema,
  createPedidoSchema,
  updatePedidoSchema,
  createDetallePedidoSchema,
  updateDetallePedidoSchema,
  CreatePedidoInput,
  UpdatePedidoInput,
  CreateDetallePedidoInput,
  UpdateDetallePedidoInput,
  esTransicionValida,
  PedidoEstado,
  DetallePedidoEstado,
} from "@plato/shared";

export const pedidosRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

function mapEstadoPrismaToShared(estado: string): PedidoEstado {
  const map: Record<string, PedidoEstado> = {
    PENDIENTE: "pendiente",
    EN_PREPARACION: "en_preparacion",
    LISTO: "listo",
    ENTREGADO: "entregado",
    COBRADO: "cobrado",
    ANULADO: "anulado",
  };
  return map[estado] ?? "pendiente";
}

function mapEstadoSharedToPrisma(estado: string): "PENDIENTE" | "EN_PREPARACION" | "LISTO" | "ENTREGADO" | "COBRADO" | "ANULADO" {
  const map: Record<string, "PENDIENTE" | "EN_PREPARACION" | "LISTO" | "ENTREGADO" | "COBRADO" | "ANULADO"> = {
    pendiente: "PENDIENTE",
    en_preparacion: "EN_PREPARACION",
    listo: "LISTO",
    entregado: "ENTREGADO",
    cobrado: "COBRADO",
    anulado: "ANULADO",
  };
  return map[estado] ?? "PENDIENTE";
}

function mapDetalleEstadoPrismaToShared(estado: string): DetallePedidoEstado {
  const map: Record<string, DetallePedidoEstado> = {
    PENDIENTE: "pendiente",
    EN_PREPARACION: "en_preparacion",
    LISTO: "listo",
    ENTREGADO: "entregado",
    ANULADO: "anulado",
  };
  return map[estado] ?? "pendiente";
}

function mapDetalleEstadoSharedToPrisma(estado: string): "PENDIENTE" | "EN_PREPARACION" | "LISTO" | "ENTREGADO" | "ANULADO" {
  const map: Record<string, "PENDIENTE" | "EN_PREPARACION" | "LISTO" | "ENTREGADO" | "ANULADO"> = {
    pendiente: "PENDIENTE",
    en_preparacion: "EN_PREPARACION",
    listo: "LISTO",
    entregado: "ENTREGADO",
    anulado: "ANULADO",
  };
  return map[estado] ?? "PENDIENTE";
}

function mapPedido(p: any) {
  return {
    id: p.id,
    mesaId: p.mesaId,
    mesa: p.mesa ? { numero: p.mesa.numero, zona: p.mesa.zona } : null,
    meseroId: p.meseroId,
    mesero: p.mesero ? { nombre: p.mesero.nombre } : null,
    estado: mapEstadoPrismaToShared(p.estado),
    total: Number(p.total),
    notas: p.notas,
    abiertoEn: p.creadoEn,
    cerradoEn: p.cobradoEn,
    detalles: p.detalles.map((d: any) => ({
      id: d.id,
      productoId: d.productoId,
      producto: d.producto ? { nombre: d.producto.nombre, precio: Number(d.producto.precio) } : null,
      cantidad: d.cantidad,
      precioUnitario: Number(d.precioUnitario),
      subtotal: Number(d.subtotal),
      estado: mapDetalleEstadoPrismaToShared(d.estado),
      notas: d.notas,
    })),
  };
}

/** GET /api/v1/pedidos - Listar pedidos (con filtros) */
pedidosRouter.get("/", authMiddleware, async (req, res) => {
  const { mesaId, estado, meseroId, desde, hasta } = req.query;

  const where: any = {};

  if (mesaId && typeof mesaId === "string") where.mesaId = mesaId;
  if (meseroId && typeof meseroId === "string") where.meseroId = meseroId;
  if (estado && typeof estado === "string") {
    const parsed = pedidoEstadoSchema.safeParse(estado);
    if (parsed.success) where.estado = mapEstadoSharedToPrisma(parsed.data);
  }
  if (desde || hasta) {
    where.creadoEn = {};
    if (desde) where.creadoEn.gte = new Date(desde as string);
    if (hasta) where.creadoEn.lte = new Date(hasta as string);
  }

  // MESERO solo ve sus pedidos
  if (req.user && req.user.rol === "MESERO") {
    where.meseroId = req.user.id;
  }

  const pedidos = await prisma.pedido.findMany({
    where,
    include: {
      mesa: { select: { numero: true, zona: true } },
      mesero: { select: { nombre: true } },
      detalles: {
        include: { producto: { select: { nombre: true, precio: true } } },
        orderBy: { creadoEn: "asc" },
      },
    },
    orderBy: { creadoEn: "desc" },
  });

  res.json({ data: pedidos.map(mapPedido), meta: { total: pedidos.length } });
});

/** GET /api/v1/pedidos/:id - Obtener pedido por ID */
pedidosRouter.get("/:id", authMiddleware, async (req, res) => {
  const id = getIdParam(req);
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: {
      mesa: { select: { numero: true, zona: true } },
      mesero: { select: { nombre: true } },
      detalles: {
        include: { producto: { select: { nombre: true, precio: true } } },
        orderBy: { creadoEn: "asc" },
      },
    },
  });

  if (!pedido) {
    throw new HttpError(404, "PEDIDO_NOT_FOUND", `No existe el pedido '${id}'.`);
  }

  // MESERO solo ve sus pedidos
  if (req.user && req.user.rol === "MESERO" && pedido.meseroId !== req.user.id) {
    throw new HttpError(403, "FORBIDDEN", "No tiene acceso a este pedido.");
  }

  res.json({ data: mapPedido(pedido) });
});

/** POST /api/v1/pedidos - Crear pedido (requiere pedidos:write) */
pedidosRouter.post("/", authMiddleware, requirePermiso("pedidos:write"), async (req, res) => {
  const parsed = createPedidoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de pedido inválidos.", parsed.error.issues);
  }

  const data: CreatePedidoInput = parsed.data;

  // Verificar que la mesa existe y está disponible
  const mesa = await prisma.mesa.findUnique({
    where: { id: data.mesaId },
    select: { id: true, numero: true, estado: true, meseroId: true },
  });

  if (!mesa) {
    throw new HttpError(404, "MESA_NOT_FOUND", "La mesa no existe.");
  }

  if (mesa.estado === "FUERA_DE_SERVICIO") {
    throw new HttpError(400, "MESA_UNAVAILABLE", "La mesa está fuera de servicio.");
  }

  // Verificar productos y calcular total
  let total = 0;
  const detallesData: any[] = [];

  for (const det of data.detalles) {
    const producto = await prisma.producto.findUnique({
      where: { id: det.productoId },
      select: { id: true, nombre: true, precio: true, disponible: true },
    });

    if (!producto) {
      throw new HttpError(400, "PRODUCTO_NOT_FOUND", `Producto ${det.productoId} no encontrado.`);
    }

    if (!producto.disponible) {
      throw new HttpError(400, "PRODUCTO_UNAVAILABLE", `Producto ${producto.nombre} no disponible.`);
    }

    const precioUnitario = Number(producto.precio);
    const subtotal = precioUnitario * det.cantidad;
    total += subtotal;

    detallesData.push({
      productoId: det.productoId,
      cantidad: det.cantidad,
      precioUnitario,
      subtotal,
      notas: det.notas ?? null,
      estado: "PENDIENTE",
    });
  }

  // Crear pedido en transacción
  const pedido = await prisma.$transaction(async (tx) => {
    // Actualizar mesa a OCUPADA si estaba libre
    if (mesa.estado === "LIBRE") {
      await tx.mesa.update({
        where: { id: data.mesaId },
        data: { estado: "OCUPADA", meseroId: req.user!.id },
      });
    }

    const nuevoPedido = await tx.pedido.create({
      data: {
        mesaId: data.mesaId,
        meseroId: req.user!.id,
        estado: "PENDIENTE",
        total,
        notas: data.notas ?? null,
        detalles: { create: detallesData },
      },
      include: {
        mesa: { select: { numero: true, zona: true } },
        mesero: { select: { nombre: true } },
        detalles: { include: { producto: { select: { nombre: true, precio: true } } } },
      },
    });

    return nuevoPedido;
  });

  res.status(201).json({ data: mapPedido(pedido) });
});

/** PUT /api/v1/pedidos/:id - Actualizar pedido (estado, notas) */
pedidosRouter.put("/:id", authMiddleware, requirePermiso("pedidos:write"), async (req, res) => {
  const id = getIdParam(req);
  const parsed = updatePedidoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de actualización inválidos.", parsed.error.issues);
  }

  const data: UpdatePedidoInput = parsed.data;

  const existing = await prisma.pedido.findUnique({
    where: { id },
    include: { detalles: true },
  });

  if (!existing) {
    throw new HttpError(404, "PEDIDO_NOT_FOUND", `No existe el pedido '${id}'.`);
  }

  // MESERO solo edita sus pedidos
  if (req.user && req.user.rol === "MESERO" && existing.meseroId !== req.user.id) {
    throw new HttpError(403, "FORBIDDEN", "No puede editar pedidos de otro mesero.");
  }

  const updateData: any = {};
  if (data.notas !== undefined) updateData.notas = data.notas;

  // Validar transición de estado
  if (data.estado !== undefined) {
    const estadoActual = mapEstadoPrismaToShared(existing.estado);
    if (!esTransicionValida(estadoActual, data.estado)) {
      throw new HttpError(400, "INVALID_TRANSITION", `No se puede cambiar de ${estadoActual} a ${data.estado}.`);
    }
    updateData.estado = mapEstadoSharedToPrisma(data.estado);

    // Si pasa a COBRADO, cerrar timestamp
    if (data.estado === "cobrado") {
      updateData.cobradoEn = new Date();
    }
  }

  const pedido = await prisma.pedido.update({
    where: { id },
    data: updateData,
    include: {
      mesa: { select: { numero: true, zona: true } },
      mesero: { select: { nombre: true } },
      detalles: { include: { producto: { select: { nombre: true, precio: true } } } },
    },
  });

  res.json({ data: mapPedido(pedido) });
});

/** POST /api/v1/pedidos/:id/detalles - Agregar línea a pedido */
pedidosRouter.post("/:id/detalles", authMiddleware, requirePermiso("pedidos:write"), async (req, res) => {
  const id = getIdParam(req);
  const parsed = createDetallePedidoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de línea inválidos.", parsed.error.issues);
  }

  const data: CreateDetallePedidoInput = parsed.data;

  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: { detalles: true },
  });

  if (!pedido) {
    throw new HttpError(404, "PEDIDO_NOT_FOUND", `No existe el pedido '${id}'.`);
  }

  if (pedido.estado !== "PENDIENTE") {
    throw new HttpError(400, "PEDIDO_NOT_EDITABLE", "Solo se pueden agregar líneas a pedidos pendientes.");
  }

  // MESERO solo edita sus pedidos
  if (req.user && req.user.rol === "MESERO" && pedido.meseroId !== req.user.id) {
    throw new HttpError(403, "FORBIDDEN", "No puede editar pedidos de otro mesero.");
  }

  const producto = await prisma.producto.findUnique({
    where: { id: data.productoId },
    select: { id: true, nombre: true, precio: true, disponible: true },
  });

  if (!producto) {
    throw new HttpError(400, "PRODUCTO_NOT_FOUND", "Producto no encontrado.");
  }

  if (!producto.disponible) {
    throw new HttpError(400, "PRODUCTO_UNAVAILABLE", `Producto ${producto.nombre} no disponible.`);
  }

  const precioUnitario = Number(producto.precio);
  const subtotal = precioUnitario * data.cantidad;

  const detalle = await prisma.$transaction(async (tx) => {
    const nuevoDetalle = await tx.detallePedido.create({
      data: {
        pedidoId: id,
        productoId: data.productoId,
        cantidad: data.cantidad,
        precioUnitario,
        subtotal,
        notas: data.notas ?? null,
        estado: "PENDIENTE",
      },
      include: { producto: { select: { nombre: true, precio: true } } },
    });

    // Actualizar total del pedido
    await tx.pedido.update({
      where: { id },
      data: { total: { increment: subtotal } },
    });

    return nuevoDetalle;
  });

  res.status(201).json({
    data: {
      id: detalle.id,
      productoId: detalle.productoId,
      producto: detalle.producto,
      cantidad: detalle.cantidad,
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
      estado: "pendiente",
      notas: detalle.notas,
    },
  });
});

/** PUT /api/v1/pedidos/:id/detalles/:detalleId - Actualizar línea */
pedidosRouter.put(
  "/:id/detalles/:detalleId",
  authMiddleware,
  requirePermiso("pedidos:write"),
  async (req, res) => {
    const id = getIdParam(req);
    const detalleId = req.params.detalleId;
    if (Array.isArray(detalleId)) throw new HttpError(400, "INVALID_ID", "ID de línea inválido.");

    const parsed = updateDetallePedidoSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new HttpError(400, "VALIDATION_ERROR", "Datos de actualización inválidos.", parsed.error.issues);
    }

    const data: UpdateDetallePedidoInput = parsed.data;

    const detalle = await prisma.detallePedido.findUnique({
      where: { id: detalleId },
      include: { pedido: true, producto: { select: { nombre: true, precio: true } } },
    });

    if (!detalle || detalle.pedidoId !== id) {
      throw new HttpError(404, "DETALLE_NOT_FOUND", "Línea de pedido no encontrada.");
    }

    if (detalle.pedido.estado !== "PENDIENTE" && detalle.pedido.estado !== "EN_PREPARACION") {
      throw new HttpError(400, "PEDIDO_NOT_EDITABLE", "No se puede editar líneas en este estado.");
    }

    // MESERO solo edita sus pedidos
    if (req.user && req.user.rol === "MESERO" && detalle.pedido.meseroId !== req.user.id) {
      throw new HttpError(403, "FORBIDDEN", "No puede editar pedidos de otro mesero.");
    }

    const updateData: any = {};
    if (data.cantidad !== undefined) {
      // Recalcular subtotal si cambia cantidad
      const precioUnitario = Number(detalle.precioUnitario);
      updateData.cantidad = data.cantidad;
      updateData.subtotal = precioUnitario * data.cantidad;
    }
    if (data.notas !== undefined) updateData.notas = data.notas;
    if (data.estado !== undefined) {
      const estadoActual = mapDetalleEstadoPrismaToShared(detalle.estado);
      if (!esTransicionValida(estadoActual, data.estado, true)) {
        throw new HttpError(400, "INVALID_TRANSITION", `Transición inválida para línea.`);
      }
      updateData.estado = mapDetalleEstadoSharedToPrisma(data.estado);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedDetalle = await tx.detallePedido.update({
        where: { id: detalleId },
        data: updateData,
        include: { producto: { select: { nombre: true, precio: true } } },
      });

      // Recalcular total del pedido si cambió subtotal
      if (updateData.subtotal !== undefined) {
        const diferencia = Number(updateData.subtotal) - Number(detalle.subtotal);
        await tx.pedido.update({
          where: { id },
          data: { total: { increment: diferencia } },
        });
      }

      return updatedDetalle;
    });

    res.json({
      data: {
        id: updated.id,
        productoId: updated.productoId,
        producto: updated.producto,
        cantidad: updated.cantidad,
        precioUnitario: Number(updated.precioUnitario),
        subtotal: Number(updated.subtotal),
        estado: mapDetalleEstadoPrismaToShared(updated.estado),
        notas: updated.notas,
      },
    });
  }
);

/** DELETE /api/v1/pedidos/:id/detalles/:detalleId - Eliminar línea */
pedidosRouter.delete(
  "/:id/detalles/:detalleId",
  authMiddleware,
  requirePermiso("pedidos:write"),
  async (req, res) => {
    const id = getIdParam(req);
    const detalleId = req.params.detalleId;
    if (Array.isArray(detalleId)) throw new HttpError(400, "INVALID_ID", "ID de línea inválido.");

    const detalle = await prisma.detallePedido.findUnique({
      where: { id: detalleId },
      include: { pedido: true },
    });

    if (!detalle || detalle.pedidoId !== id) {
      throw new HttpError(404, "DETALLE_NOT_FOUND", "Línea de pedido no encontrada.");
    }

    if (detalle.pedido.estado !== "PENDIENTE") {
      throw new HttpError(400, "PEDIDO_NOT_EDITABLE", "Solo se pueden eliminar líneas de pedidos pendientes.");
    }

    // MESERO solo edita sus pedidos
    if (req.user && req.user.rol === "MESERO" && detalle.pedido.meseroId !== req.user.id) {
      throw new HttpError(403, "FORBIDDEN", "No puede editar pedidos de otro mesero.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.detallePedido.delete({ where: { id: detalleId } });

      // Recalcular total del pedido
      await tx.pedido.update({
        where: { id },
        data: { total: { decrement: Number(detalle.subtotal) } },
      });
    });

    res.status(204).send();
  }
);

/** GET /api/v1/pedidos/cocina - Vista cocina (pedidos pendientes/en preparación) */
pedidosRouter.get("/cocina", authMiddleware, requireRol("COCINA", "ADMIN", "GERENTE"), async (req, res) => {
  const pedidos = await prisma.pedido.findMany({
    where: {
      estado: { in: ["PENDIENTE", "EN_PREPARACION"] },
    },
    include: {
      mesa: { select: { numero: true, zona: true } },
      mesero: { select: { nombre: true } },
      detalles: {
        where: { estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] } },
        include: { producto: { select: { nombre: true } } },
        orderBy: { creadoEn: "asc" },
      },
    },
    orderBy: { creadoEn: "asc" },
  });

  res.json({
    data: pedidos.map((p) => ({
      id: p.id,
      mesa: p.mesa,
      mesero: p.mesero?.nombre,
      estado: mapEstadoPrismaToShared(p.estado),
      abiertoEn: p.creadoEn,
      detalles: p.detalles.map((d: any) => ({
        id: d.id,
        producto: d.producto?.nombre,
        cantidad: d.cantidad,
        estado: mapDetalleEstadoPrismaToShared(d.estado),
        notas: d.notas,
      })),
    })),
    meta: { total: pedidos.length },
  });
});