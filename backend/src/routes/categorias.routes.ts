import { Router, Request } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { authMiddleware, requirePermiso } from "../middleware/auth";
import {
  createCategoriaSchema,
  updateCategoriaSchema,
  CreateCategoriaInput,
  UpdateCategoriaInput,
} from "@plato/shared";

export const categoriasRouter = Router();

function getIdParam(req: Request): string {
  const id = req.params.id;
  if (Array.isArray(id)) throw new HttpError(400, "INVALID_ID", "ID inválido.");
  return id;
}

/** GET /api/v1/categorias - Listar categorías */
categoriasRouter.get("/", async (req, res) => {
  const soloActivas = req.query.activas === "true";

  const categorias = await prisma.categoria.findMany({
    where: soloActivas ? { activo: true } : {},
    orderBy: { orden: "asc" },
  });

  res.json({ data: categorias, meta: { total: categorias.length } });
});

/** GET /api/v1/categorias/:id - Obtener categoría por ID */
categoriasRouter.get("/:id", async (req, res) => {
  const id = getIdParam(req);
  const categoria = await prisma.categoria.findUnique({ where: { id } });

  if (!categoria) {
    throw new HttpError(404, "CATEGORIA_NOT_FOUND", `No existe la categoría '${id}'.`);
  }

  res.json({ data: categoria });
});

/** POST /api/v1/categorias - Crear categoría (requiere productos:write) */
categoriasRouter.post("/", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const parsed = createCategoriaSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de categoría inválidos.", parsed.error.issues);
  }

  const data: CreateCategoriaInput = parsed.data;

  // Verificar nombre único
  const existing = await prisma.categoria.findFirst({ where: { nombre: data.nombre } });
  if (existing) {
    throw new HttpError(409, "CATEGORIA_NOMBRE_EXISTS", `Ya existe una categoría con nombre '${data.nombre}'.`);
  }

  const categoria = await prisma.categoria.create({ data });

  res.status(201).json({ data: categoria });
});

/** PUT /api/v1/categorias/:id - Actualizar categoría (requiere productos:write) */
categoriasRouter.put("/:id", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const id = getIdParam(req);
  const parsed = updateCategoriaSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de actualización inválidos.", parsed.error.issues);
  }

  const data: UpdateCategoriaInput = parsed.data;

  const existing = await prisma.categoria.findUnique({ where: { id } });
  if (!existing) {
    throw new HttpError(404, "CATEGORIA_NOT_FOUND", `No existe la categoría '${id}'.`);
  }

  // Verificar nombre único si se cambia
  if (data.nombre !== undefined && data.nombre !== existing.nombre) {
    const conflict = await prisma.categoria.findFirst({ where: { nombre: data.nombre } });
    if (conflict) {
      throw new HttpError(409, "CATEGORIA_NOMBRE_EXISTS", `Ya existe una categoría con nombre '${data.nombre}'.`);
    }
  }

  const updateData: any = {};
  if (data.nombre !== undefined) updateData.nombre = data.nombre;
  if (data.descripcion !== undefined) updateData.descripcion = data.descripcion;
  if (data.orden !== undefined) updateData.orden = data.orden;
  if (data.activo !== undefined) updateData.activo = data.activo;

  const categoria = await prisma.categoria.update({ where: { id }, data: updateData });

  res.json({ data: categoria });
});

/** DELETE /api/v1/categorias/:id - Eliminar categoría (requiere productos:write) */
categoriasRouter.delete("/:id", authMiddleware, requirePermiso("productos:write"), async (req, res) => {
  const id = getIdParam(req);

  const existing = await prisma.categoria.findUnique({
    where: { id },
    include: { productos: { take: 1 } },
  });

  if (!existing) {
    throw new HttpError(404, "CATEGORIA_NOT_FOUND", `No existe la categoría '${id}'.`);
  }

  if (existing.productos.length > 0) {
    throw new HttpError(409, "CATEGORIA_HAS_PRODUCTS", "No se puede eliminar una categoría con productos asociados.");
  }

  await prisma.categoria.delete({ where: { id } });

  res.status(204).send();
});