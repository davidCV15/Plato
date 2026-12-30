import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso } from "../middleware/auth";
import {
  abrirCajaSchema,
  cerrarCajaSchema,
  AbrirCajaInput,
  CerrarCajaInput,
  tipoMovimientoCajaLabels,
  estadoCajaLabels,
  TipoMovimientoCaja,
  EstadoCaja,
} from "@plato/shared";

export const cajasRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

/** GET /api/v1/cajas - Lista cajas con filtro opcional de estado */
cajasRouter.get("/", authMiddleware, async (req, res) => {
  const { estado } = req.query as { estado?: EstadoCaja };

  const where = estado ? { estado } : {};

  const cajas = await prisma.caja.findMany({
    where,
    include: {
      usuario: { select: { id: true, nombre: true, rol: true } },
      _count: { select: { movimientos: true } },
    },
    orderBy: { apertura: "desc" },
  });

  res.json({
    data: cajas.map((c) => ({
      id: c.id,
      usuarioId: c.usuarioId,
      usuario: c.usuario,
      apertura: c.apertura,
      cierre: c.cierre,
      montoInicial: Number(c.montoInicial),
      montoFinal: c.montoFinal ? Number(c.montoFinal) : null,
      diferencia: c.diferencia ? Number(c.diferencia) : null,
      estado: c.estado as EstadoCaja,
      estadoLabel: estadoCajaLabels[c.estado as EstadoCaja],
      notas: c.notas,
      cantidadMovimientos: c._count.movimientos,
    })),
    meta: { total: cajas.length },
  });
});

/** GET /api/v1/cajas/:id - Detalle de caja con movimientos */
cajasRouter.get("/:id", authMiddleware, async (req, res) => {
  const cajaId = getIdParam(req);

  const caja = await prisma.caja.findUnique({
    where: { id: cajaId },
    include: {
      usuario: { select: { id: true, nombre: true, rol: true } },
      movimientos: {
        include: { creadoPor: { select: { id: true, nombre: true } } },
        orderBy: { creadoEn: "asc" },
      },
    },
  });

  if (!caja) {
    throw new HttpError(404, "CAJA_NOT_FOUND", "La caja no existe.");
  }

  res.json({
    data: {
      id: caja.id,
      usuarioId: caja.usuarioId,
      usuario: caja.usuario,
      apertura: caja.apertura,
      cierre: caja.cierre,
      montoInicial: Number(caja.montoInicial),
      montoFinal: caja.montoFinal ? Number(caja.montoFinal) : null,
      diferencia: caja.diferencia ? Number(caja.diferencia) : null,
      estado: caja.estado as EstadoCaja,
      estadoLabel: estadoCajaLabels[caja.estado as EstadoCaja],
      notas: caja.notas,
      movimientos: caja.movimientos.map((m) => ({
        id: m.id,
        tipo: m.tipo as TipoMovimientoCaja,
        tipoLabel: tipoMovimientoCajaLabels[m.tipo as TipoMovimientoCaja],
        monto: Number(m.monto),
        descripcion: m.descripcion,
        referenciaId: m.referenciaId,
        creadoEn: m.creadoEn,
        creadoPorId: m.creadoPorId,
        creadoPor: m.creadoPor.nombre,
      })),
    },
  });
});

/** POST /api/v1/cajas - Abrir caja (requiere cajas:write) */
cajasRouter.post(
  "/",
  authMiddleware,
  requirePermiso("cajas:write"),
  async (req, res) => {
    const parsed = abrirCajaSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new HttpError(
        400,
        "VALIDATION_ERROR",
        "Datos de apertura inválidos.",
        parsed.error.issues,
      );
    }

    const data: AbrirCajaInput = parsed.data;

    // Verificar que no haya una caja abierta para este usuario
    const cajaAbierta = await prisma.caja.findFirst({
      where: { usuarioId: req.user!.id, estado: "ABIERTA" },
    });

    if (cajaAbierta) {
      throw new HttpError(
        409,
        "CAJA_YA_ABIERTA",
        "Ya tiene una caja abierta. Ciérrela antes de abrir una nueva.",
      );
    }

    const caja = await prisma.caja.create({
      data: {
        usuarioId: req.user!.id,
        montoInicial: data.montoInicial,
        estado: "ABIERTA",
        notas: data.notas ?? null,
      },
      include: {
        usuario: { select: { id: true, nombre: true, rol: true } },
      },
    });

    // Registrar movimiento de apertura
    await prisma.movimientoCaja.create({
      data: {
        cajaId: caja.id,
        tipo: "APERTURA",
        monto: data.montoInicial,
        descripcion: "Apertura de caja",
        creadoPorId: req.user!.id,
      },
    });

    res.status(201).json({
      data: {
        id: caja.id,
        usuarioId: caja.usuarioId,
        usuario: caja.usuario,
        apertura: caja.apertura,
        montoInicial: Number(caja.montoInicial),
        estado: caja.estado as EstadoCaja,
        estadoLabel: estadoCajaLabels[caja.estado as EstadoCaja],
        notas: caja.notas,
      },
    });
  },
);

/** PATCH /api/v1/cajas/:id/cierre - Cerrar caja (requiere cajas:write) */
cajasRouter.patch(
  "/:id/cierre",
  authMiddleware,
  requirePermiso("cajas:write"),
  async (req, res) => {
    const cajaId = getIdParam(req);
    const parsed = cerrarCajaSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new HttpError(
        400,
        "VALIDATION_ERROR",
        "Datos de cierre inválidos.",
        parsed.error.issues,
      );
    }

    const data: CerrarCajaInput = parsed.data;

    const caja = await prisma.caja.findUnique({
      where: { id: cajaId },
      include: {
        movimientos: true,
      },
    });

    if (!caja) {
      throw new HttpError(404, "CAJA_NOT_FOUND", "La caja no existe.");
    }

    if (caja.estado === "CERRADA") {
      throw new HttpError(409, "CAJA_YA_CERRADA", "La caja ya está cerrada.");
    }

    // Calcular arqueo basado en movimientos y pagos del período
    const apertura = caja.apertura;
    const pedidosCobrados = await prisma.pago.findMany({
      where: {
        creadoEn: { gte: apertura },
      },
      include: { pedido: true },
    });

    const totalVentas = pedidosCobrados.reduce(
      (sum, p) => sum + Number(p.pedido.total),
      0,
    );
    const totalPagos = pedidosCobrados.reduce(
      (sum, p) => sum + Number(p.monto) + Number(p.propina),
      0,
    );

    const diferencia = data.montoFinal - Number(caja.montoInicial);

    const cajaCerrada = await prisma.caja.update({
      where: { id: cajaId },
      data: {
        cierre: new Date(),
        montoFinal: data.montoFinal,
        diferencia,
        estado: "CERRADA",
      },
      include: {
        usuario: { select: { id: true, nombre: true, rol: true } },
      },
    });

    // Registrar movimiento de cierre
    await prisma.movimientoCaja.create({
      data: {
        cajaId: cajaId,
        tipo: "CIERRE",
        monto: data.montoFinal,
        descripcion: `Cierre de caja. Diferencia: ${diferencia.toFixed(2)}`,
        creadoPorId: req.user!.id,
      },
    });

    res.json({
      data: {
        id: cajaCerrada.id,
        usuarioId: cajaCerrada.usuarioId,
        usuario: cajaCerrada.usuario,
        apertura: cajaCerrada.apertura,
        cierre: cajaCerrada.cierre,
        montoInicial: Number(cajaCerrada.montoInicial),
        montoFinal: cajaCerrada.montoFinal
          ? Number(cajaCerrada.montoFinal)
          : null,
        diferencia: cajaCerrada.diferencia
          ? Number(cajaCerrada.diferencia)
          : null,
        estado: cajaCerrada.estado as EstadoCaja,
        estadoLabel: estadoCajaLabels[cajaCerrada.estado as EstadoCaja],
        notas: cajaCerrada.notas,
        arqueo: {
          cajaId: cajaId,
          montoInicial: Number(caja.montoInicial),
          montoFinal: data.montoFinal,
          diferencia,
          totalVentas,
          totalPagos,
          totalAnulaciones: 0,
          totalDescuentos: 0,
          cantidadMovimientos: caja.movimientos.length + 1,
        },
      },
    });
  },
);

/** GET /api/v1/cajas/:id/movimientos - Movimientos de una caja */
cajasRouter.get("/:id/movimientos", authMiddleware, async (req, res) => {
  const cajaId = getIdParam(req);

  const caja = await prisma.caja.findUnique({
    where: { id: cajaId },
    select: { id: true },
  });

  if (!caja) {
    throw new HttpError(404, "CAJA_NOT_FOUND", "La caja no existe.");
  }

  const movimientos = await prisma.movimientoCaja.findMany({
    where: { cajaId },
    include: { creadoPor: { select: { id: true, nombre: true } } },
    orderBy: { creadoEn: "asc" },
  });

  res.json({
    data: movimientos.map((m) => ({
      id: m.id,
      tipo: m.tipo as TipoMovimientoCaja,
      tipoLabel: tipoMovimientoCajaLabels[m.tipo as TipoMovimientoCaja],
      monto: Number(m.monto),
      descripcion: m.descripcion,
      referenciaId: m.referenciaId,
      creadoEn: m.creadoEn,
      creadoPorId: m.creadoPorId,
      creadoPor: m.creadoPor.nombre,
    })),
    meta: { total: movimientos.length },
  });
});

/** GET /api/v1/cajas/:id/arqueo - Arqueo de caja */
cajasRouter.get("/:id/arqueo", authMiddleware, async (req, res) => {
  const cajaId = getIdParam(req);

  const caja = await prisma.caja.findUnique({
    where: { id: cajaId },
  });

  if (!caja) {
    throw new HttpError(404, "CAJA_NOT_FOUND", "La caja no existe.");
  }

  const pedidosCobrados = await prisma.pago.findMany({
    where: {
      creadoEn: { gte: caja.apertura },
    },
    include: { pedido: true },
  });

  const totalVentas = pedidosCobrados.reduce(
    (sum, p) => sum + Number(p.pedido.total),
    0,
  );
  const totalPagos = pedidosCobrados.reduce(
    (sum, p) => sum + Number(p.monto) + Number(p.propina),
    0,
  );
  const diferencia = (caja.montoFinal
    ? Number(caja.montoFinal)
    : Number(caja.montoInicial)) - Number(caja.montoInicial);

  res.json({
    data: {
      cajaId,
      montoInicial: Number(caja.montoInicial),
      montoFinal: caja.montoFinal ? Number(caja.montoFinal) : null,
      diferencia,
      totalVentas,
      totalPagos,
      totalAnulaciones: 0,
      totalDescuentos: 0,
      cantidadMovimientos: 0,
    },
  });
});
