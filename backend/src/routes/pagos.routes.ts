import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso, requireRol } from "../middleware/auth";
import {
  metodoPagoSchema,
  createPagoSchema,
  createFacturaSchema,
  CreatePagoInput,
  CreateFacturaInput,
  MetodoPago,
} from "@plato/shared";

export const pagosRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

const TAX_RATE = Number(process.env.TAX_RATE ?? 0.19);
const INVOICE_PREFIX = process.env.INVOICE_PREFIX ?? "FAC";

/** Genera número de factura secuencial. */
async function generarNumeroFactura(): Promise<string> {
  const ultima = await prisma.factura.findFirst({
    orderBy: { creadoEn: "desc" },
    select: { numero: true },
  });

  let secuencia = 1;
  if (ultima) {
    const match = ultima.numero.match(/(\d+)$/);
    if (match) secuencia = Number(match[1]) + 1;
  }

  return `${INVOICE_PREFIX}-${String(secuencia).padStart(6, "0")}`;
}

/** POST /api/v1/pagos - Registrar pago (requiere pagos:write) */
pagosRouter.post("/", authMiddleware, requirePermiso("pagos:write"), async (req, res) => {
  const parsed = createPagoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de pago inválidos.", parsed.error.issues);
  }

  const data: CreatePagoInput = parsed.data;

  // Verificar que el pedido existe y no está cobrado/anulado
  const pedido = await prisma.pedido.findUnique({
    where: { id: data.pedidoId },
    include: { pagos: true, mesa: { select: { id: true, numero: true } } },
  });

  if (!pedido) {
    throw new HttpError(404, "PEDIDO_NOT_FOUND", "El pedido no existe.");
  }

  if (pedido.estado === "COBRADO" || pedido.estado === "ANULADO") {
    throw new HttpError(400, "PEDIDO_NOT_PAYABLE", `No se puede pagar un pedido ${pedido.estado.toLowerCase()}.`);
  }

  // Validar que el monto no exceda lo pendiente
  const totalPagado = pedido.pagos.reduce((sum, p) => sum + Number(p.monto) + Number(p.propina), 0);
  const pendiente = Number(pedido.total) - totalPagado;
  const montoTotal = data.monto + data.propina;

  if (montoTotal > pendiente + 0.01) {
    // Tolerancia 1 centavo por redondeo
    throw new HttpError(400, "AMOUNT_EXCEEDS", `Monto excede lo pendiente (${pendiente.toFixed(2)}).`);
  }

  // Si es pago mixto, validar desglose
  if (data.metodo === "mixto") {
    if (!data.desglose || data.desglose.length === 0) {
      throw new HttpError(400, "VALIDATION_ERROR", "Pago mixto requiere desglose.");
    }
    const sumaDesglose = data.desglose.reduce((s, d) => s + d.monto, 0);
    if (Math.abs(sumaDesglose - data.monto) > 0.01) {
      throw new HttpError(400, "VALIDATION_ERROR", "Desglose no suma el monto total.");
    }
  }

  // Crear pago y actualizar pedido en transacción
  const resultado = await prisma.$transaction(async (tx) => {
    const pago = await tx.pago.create({
      data: {
        pedidoId: data.pedidoId,
        metodo: data.metodo.toUpperCase() as any,
        monto: data.monto,
        propina: data.propina,
        referencia: data.referencia ?? null,
        cajeroId: req.user!.id,
      },
      include: {
        cajero: { select: { nombre: true } },
      },
    });

    // Actualizar total pagado y verificar si se completó
    const nuevoTotalPagado = totalPagado + montoTotal;

    if (Math.abs(nuevoTotalPagado - Number(pedido.total)) <= 0.01) {
      // Pedido completamente pagado
      await tx.pedido.update({
        where: { id: data.pedidoId },
        data: {
          estado: "COBRADO",
          cobradoEn: new Date(),
        },
      });

      // Liberar mesa si no tiene otros pedidos activos
      const otrosPedidos = await tx.pedido.count({
        where: {
          mesaId: pedido.mesa.id,
          estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"] },
          NOT: { id: data.pedidoId },
        },
      });

      if (otrosPedidos === 0) {
        await tx.mesa.update({
          where: { id: pedido.mesa.id },
          data: { estado: "LIBRE", meseroId: null },
        });
      }
    }

    return pago;
  });

  res.status(201).json({
    data: {
      id: resultado.id,
      pedidoId: resultado.pedidoId,
      metodo: resultado.metodo.toLowerCase() as MetodoPago,
      monto: Number(resultado.monto),
      propina: Number(resultado.propina),
      referencia: resultado.referencia,
      cajeroId: resultado.cajeroId,
      cajero: resultado.cajero.nombre,
      creadoEn: resultado.creadoEn,
    },
  });
});

/** GET /api/v1/pagos/pedido/:pedidoId - Pagos de un pedido */
pagosRouter.get("/pedido/:pedidoId", authMiddleware, async (req, res) => {
  const pedidoId = getIdParam(req);

  const pagos = await prisma.pago.findMany({
    where: { pedidoId },
    include: { cajero: { select: { nombre: true } } },
    orderBy: { creadoEn: "asc" },
  });

  res.json({
    data: pagos.map((p) => ({
      id: p.id,
      pedidoId: p.pedidoId,
      metodo: p.metodo.toLowerCase() as MetodoPago,
      monto: Number(p.monto),
      propina: Number(p.propina),
      referencia: p.referencia,
      cajeroId: p.cajeroId,
      cajero: p.cajero.nombre,
      creadoEn: p.creadoEn,
    })),
    meta: { total: pagos.length },
  });
});

/** POST /api/v1/facturas - Generar factura (requiere facturas:write) */
pagosRouter.post("/facturas", authMiddleware, requirePermiso("facturas:write"), async (req, res) => {
  const parsed = createFacturaSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de factura inválidos.", parsed.error.issues);
  }

  const data: CreateFacturaInput = parsed.data;

  const pedido = await prisma.pedido.findUnique({
    where: { id: data.pedidoId },
    include: { pagos: true, detalles: { include: { producto: true } } },
  });

  if (!pedido) {
    throw new HttpError(404, "PEDIDO_NOT_FOUND", "El pedido no existe.");
  }

  if (pedido.estado !== "COBRADO") {
    throw new HttpError(400, "PEDIDO_NOT_PAID", "Solo se puede facturar un pedido cobrado.");
  }

  // Verificar si ya tiene factura
  const existing = await prisma.factura.findFirst({ where: { pedidoId: data.pedidoId } });
  if (existing) {
    throw new HttpError(409, "FACTURA_EXISTS", "Este pedido ya tiene factura generada.");
  }

  // Calcular subtotal e impuestos
  const subtotal = Number(pedido.total) / (1 + TAX_RATE);
  const impuestos = Number(pedido.total) - subtotal;

  const numero = await generarNumeroFactura();

  const factura = await prisma.factura.create({
    data: {
      numero,
      pedidoId: data.pedidoId,
      subtotal,
      impuestos,
      total: Number(pedido.total),
      clienteNombre: data.clienteNombre ?? null,
      clienteRuc: data.clienteRuc ?? null,
    },
  });

  res.status(201).json({
    data: {
      id: factura.id,
      numero: factura.numero,
      pedidoId: factura.pedidoId,
      subtotal: Number(factura.subtotal),
      impuestos: Number(factura.impuestos),
      total: Number(factura.total),
      clienteNombre: factura.clienteNombre,
      clienteRuc: factura.clienteRuc,
      creadoEn: factura.creadoEn,
    },
  });
});

/** GET /api/v1/facturas/pedido/:pedidoId - Factura de un pedido */
pagosRouter.get("/facturas/pedido/:pedidoId", authMiddleware, async (req, res) => {
  const pedidoId = getIdParam(req);

  const factura = await prisma.factura.findFirst({ where: { pedidoId } });

  if (!factura) {
    throw new HttpError(404, "FACTURA_NOT_FOUND", "No hay factura para este pedido.");
  }

  res.json({
    data: {
      id: factura.id,
      numero: factura.numero,
      pedidoId: factura.pedidoId,
      subtotal: Number(factura.subtotal),
      impuestos: Number(factura.impuestos),
      total: Number(factura.total),
      clienteNombre: factura.clienteNombre,
      clienteRuc: factura.clienteRuc,
      creadoEn: factura.creadoEn,
    },
  });
});

/** POST /api/v1/mesas/:mesaId/cerrar - Cerrar mesa (pagar + facturar en uno) */
pagosRouter.post("/mesas/:mesaId/cerrar", authMiddleware, requirePermiso("pagos:write"), async (req, res) => {
  const mesaId = getIdParam(req);

  // Buscar pedido activo en la mesa
  const pedido = await prisma.pedido.findFirst({
    where: {
      mesaId,
      estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"] },
    },
    include: {
      mesa: { select: { id: true, numero: true } },
      pagos: { include: { cajero: { select: { nombre: true } } } },
      detalles: { include: { producto: { select: { nombre: true } } } },
    },
    orderBy: { creadoEn: "desc" },
  });

  if (!pedido) {
    throw new HttpError(404, "NO_ACTIVE_ORDER", "No hay pedido activo en esta mesa.");
  }

  const { metodo, monto, propina, referencia, clienteNombre, clienteRuc, desglose } = req.body;

  // Validar método
  const metodoParse = metodoPagoSchema.safeParse(metodo);
  if (!metodoParse.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Método de pago inválido.");
  }

  // Validar monto
  const totalPagado = (pedido.pagos ?? []).reduce((sum: number, p: any) => sum + Number(p.monto) + Number(p.propina), 0);
  const pendiente = Number(pedido.total) - totalPagado;
  const montoTotal = Number(monto) + Number(propina ?? 0);

  if (montoTotal > pendiente + 0.01) {
    throw new HttpError(400, "AMOUNT_EXCEEDS", `Monto excede lo pendiente (${pendiente.toFixed(2)}).`);
  }

  // Ejecutar todo en transacción
  const resultado = await prisma.$transaction(async (tx) => {
    // 1. Registrar pago
    const pago = await tx.pago.create({
      data: {
        pedidoId: pedido.id,
        metodo: metodoParse.data.toUpperCase() as any,
        monto: Number(monto),
        propina: Number(propina ?? 0),
        referencia: referencia ?? null,
        cajeroId: req.user!.id,
      },
      include: { cajero: { select: { nombre: true } } },
    });

    // 2. Marcar pedido como cobrado
    await tx.pedido.update({
      where: { id: pedido.id },
      data: { estado: "COBRADO", cobradoEn: new Date() },
    });

    // 3. Liberar mesa
    await tx.mesa.update({
      where: { id: mesaId },
      data: { estado: "LIBRE", meseroId: null },
    });

    // 4. Generar factura automáticamente
    const subtotal = Number(pedido.total) / (1 + TAX_RATE);
    const impuestos = Number(pedido.total) - subtotal;
    const numero = await generarNumeroFactura();

    const factura = await tx.factura.create({
      data: {
        numero,
        pedidoId: pedido.id,
        subtotal,
        impuestos,
        total: Number(pedido.total),
        clienteNombre: clienteNombre ?? null,
        clienteRuc: clienteRuc ?? null,
      },
    });

    return { pago, factura };
  });

  res.json({
    data: {
      mesaId: pedido.mesa.id,
      mesaNumero: pedido.mesa.numero,
      pedidoId: pedido.id,
      total: Number(pedido.total),
      pagos: [
        {
          id: resultado.pago.id,
          metodo: resultado.pago.metodo.toLowerCase() as MetodoPago,
          monto: Number(resultado.pago.monto),
          propina: Number(resultado.pago.propina),
          referencia: resultado.pago.referencia,
          cajeroId: resultado.pago.cajeroId,
          cajero: resultado.pago.cajero.nombre,
          creadoEn: resultado.pago.creadoEn,
        },
      ],
      factura: {
        id: resultado.factura.id,
        numero: resultado.factura.numero,
        pedidoId: resultado.factura.pedidoId,
        subtotal: Number(resultado.factura.subtotal),
        impuestos: Number(resultado.factura.impuestos),
        total: Number(resultado.factura.total),
        clienteNombre: resultado.factura.clienteNombre,
        clienteRuc: resultado.factura.clienteRuc,
        creadoEn: resultado.factura.creadoEn,
      },
      cerradoEn: new Date().toISOString(),
    },
  });
});