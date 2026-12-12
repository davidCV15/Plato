import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso } from "../middleware/auth";
import {
  createProductoSchema,
  updateProductoSchema,
  CreateProductoInput,
  UpdateProductoInput,
} from "@plato/shared";

export const productosRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

/** GET /api/v1/productos - Listar productos */
productosRouter.get("/", async (req, res) => {
  const { categoriaId, disponible, q } = req.query;

  const where: any = {};

  if (categoriaId && typeof categoriaId === "string") {
    where.categoriaId = categoriaId;
  }

  if (disponible !== undefined) {
    where.disponible = disponible === "true";
  }

  if (q && typeof q === "string") {
    where.OR = [
      { nombre: { contains: q, mode: "insensitive" } },
      { descripcion: { contains: q, mode: "insensitive" } },
    ];
  }

  const productos = await prisma.producto.findMany({
    where,
    include: { categoria: { select: { id: true, nombre: true } } },
    orderBy: { nombre: "asc" },
  });

  res.json({ data: productos, meta: { total: productos.length } });
});

/** GET /api/v1/productos/:id - Obtener producto por ID */
productosRouter.get("/:id", async (req, res) => {
  const id = getIdParam(req);
  const producto = await prisma.producto.findUnique({
    where: { id },
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  if (!producto) {
    throw new HttpError(404, "PRODUCTO_NOT_FOUND", `No existe el producto '${id}'.`);
  }

  res.json({ data: producto });
});

/** POST /api/v1/productos - Crear producto (requiere productos:write) */
productosRouter.post("/", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const parsed = createProductoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de producto inválidos.", parsed.error.issues);
  }

  const data: CreateProductoInput = parsed.data;

  // Verificar que la categoría existe
  const categoria = await prisma.categoria.findUnique({ where: { id: data.categoriaId } });
  if (!categoria) {
    throw new HttpError(400, "CATEGORIA_NOT_FOUND", "La categoría especificada no existe.");
  }

  const producto = await prisma.producto.create({
    data: {
      nombre: data.nombre,
      descripcion: data.descripcion ?? null,
      precio: data.precio,
      categoriaId: data.categoriaId,
      disponible: data.disponible,
      imagenUrl: data.imagenUrl ?? null,
    },
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  res.status(201).json({ data: producto });
});

/** PUT /api/v1/productos/:id - Actualizar producto (requiere productos:write) */
productosRouter.put("/:id", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const id = getIdParam(req);
  const parsed = updateProductoSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de actualización inválidos.", parsed.error.issues);
  }

  const data: UpdateProductoInput = parsed.data;

  const existing = await prisma.producto.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "PRODUCTO_NOT_FOUND", `No existe el producto '${id}'.`);
  }

  // Verificar categoría si se cambia
  if (data.categoriaId !== undefined) {
    const categoria = await prisma.categoria.findUnique({ where: { id: data.categoriaId } });
    if (!categoria) {
      throw new HttpError(400, "CATEGORIA_NOT_FOUND", "La categoría especificada no existe.");
    }
  }

  const updateData: any = {};
  if (data.nombre !== undefined) updateData.nombre = data.nombre;
  if (data.descripcion !== undefined) updateData.descripcion = data.descripcion;
  if (data.precio !== undefined) updateData.precio = data.precio;
  if (data.categoriaId !== undefined) updateData.categoriaId = data.categoriaId;
  if (data.disponible !== undefined) updateData.disponible = data.disponible;
  if (data.imagenUrl !== undefined) updateData.imagenUrl = data.imagenUrl;

  const producto = await prisma.producto.update({
    where: { id },
    data: updateData,
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  res.json({ data: producto });
});

/** PATCH /api/v1/productos/:id/disponibilidad - Cambiar disponibilidad (requiere productos:write) */
productosRouter.patch("/:id/disponibilidad", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const id = getIdParam(req);
  const { disponible } = req.body;

  if (typeof disponible !== "boolean") {
    throw new HttpError(400, "VALIDATION_ERROR", "Campo 'disponible' debe ser boolean.");
  }

  const existing = await prisma.producto.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "PRODUCTO_NOT_FOUND", `No existe el producto '${id}'.`);
  }

  const producto = await prisma.producto.update({
    where: { id },
    data: { disponible },
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  res.json({ data: producto });
});

/** DELETE /api/v1/productos/:id - Eliminar producto (requiere productos:write) */
productosRouter.delete("/:id", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const id = getIdParam(req);

  const existing = await prisma.producto.findUnique({
    where: { id },
    include: { detalles: { take: 1 } },
  });

  if (!existing) {
    throw new HttpError(404, "PRODUCTO_NOT_FOUND", `No existe el producto '${id}'.`);
  }

  if (existing.detalles.length > 0) {
    throw new HttpError(409, "PRODUCTO_HAS_ORDERS", "No se puede eliminar un producto que tiene pedidos asociados.");
  }

  await prisma.producto.delete({ where: { id } });

  res.status(204).send();
});