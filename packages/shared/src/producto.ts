import { z } from "zod";

/** Categorías de productos. */
export const categoriaSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1).max(50),
  descripcion: z.string().max(300).nullable().default(null),
  orden: z.number().int().default(0),
  activo: z.boolean().default(true),
});

export type Categoria = z.infer<typeof categoriaSchema>;

/** Schema para crear una categoría. */
export const createCategoriaSchema = z.object({
  nombre: z.string().min(1).max(50),
  descripcion: z.string().max(300).optional().nullable(),
  orden: z.number().int().default(0),
});

export type CreateCategoriaInput = z.infer<typeof createCategoriaSchema>;

/** Schema para actualizar una categoría. */
export const updateCategoriaSchema = z.object({
  nombre: z.string().min(1).max(50).optional(),
  descripcion: z.string().max(300).optional().nullable(),
  orden: z.number().int().optional(),
  activo: z.boolean().optional(),
});

export type UpdateCategoriaInput = z.infer<typeof updateCategoriaSchema>;

// ============================================
// PRODUCTOS
// ============================================

/** Producto del catálogo. */
export const productoSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1).max(100),
  descripcion: z.string().max(500).nullable().default(null),
  precio: z.number().nonnegative(),
  categoriaId: z.string().min(1),
  categoria: categoriaSchema.optional(),
  disponible: z.boolean().default(true),
  imagenUrl: z.string().url().optional().nullable(),
});

export type Producto = z.infer<typeof productoSchema>;

/** Schema para crear un producto. */
export const createProductoSchema = z.object({
  nombre: z.string().min(1).max(100),
  descripcion: z.string().max(500).optional().nullable(),
  precio: z.number().nonnegative().max(999999.99),
  categoriaId: z.string().cuid(),
  disponible: z.boolean().default(true),
  imagenUrl: z.string().url().optional().nullable(),
});

export type CreateProductoInput = z.infer<typeof createProductoSchema>;

/** Schema para actualizar un producto. */
export const updateProductoSchema = z.object({
  nombre: z.string().min(1).max(100).optional(),
  descripcion: z.string().max(500).optional().nullable(),
  precio: z.number().nonnegative().max(999999.99).optional(),
  categoriaId: z.string().cuid().optional(),
  disponible: z.boolean().optional(),
  imagenUrl: z.string().url().optional().nullable(),
});

export type UpdateProductoInput = z.infer<typeof updateProductoSchema>;