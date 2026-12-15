"use client";

import { useEffect, useState } from "react";
import { type Producto, type CreateProductoInput, type UpdateProductoInput, type Categoria } from "@plato/shared";
import { hasPermission } from "@/lib/auth";
import { useAuth } from "@/lib/auth";

interface ProductoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProductoInput | UpdateProductoInput) => Promise<void>;
  editingProducto: Producto | null;
  categorias: Categoria[];
  isLoading: boolean;
}

export function ProductoModal({ isOpen, onClose, onSubmit, editingProducto, categorias, isLoading }: ProductoModalProps) {
  const { user } = useAuth();
  const canWrite = user ? hasPermission(user, "productos:write") : false;

  const [formData, setFormData] = useState<CreateProductoInput | UpdateProductoInput>({
    nombre: "",
    descripcion: "",
    precio: 0,
    categoriaId: "",
    disponible: true,
    imagenUrl: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CreateProductoInput, string>>>({});

  useEffect(() => {
    if (isOpen) {
      if (editingProducto) {
        setFormData({
          nombre: editingProducto.nombre,
          descripcion: editingProducto.descripcion ?? "",
          precio: Number(editingProducto.precio),
          categoriaId: editingProducto.categoriaId,
          disponible: editingProducto.disponible,
          imagenUrl: editingProducto.imagenUrl ?? "",
        });
      } else {
        setFormData({
          nombre: "",
          descripcion: "",
          precio: 0,
          categoriaId: "",
          disponible: true,
          imagenUrl: "",
        });
      }
      setErrors({});
    }
  }, [isOpen, editingProducto]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof CreateProductoInput, string>> = {};

    if (!formData.nombre || formData.nombre.trim().length === 0) {
      newErrors.nombre = "Nombre es requerido";
    } else if (formData.nombre.length > 100) {
      newErrors.nombre = "Máximo 100 caracteres";
    }

    if (formData.descripcion && formData.descripcion.length > 500) {
      newErrors.descripcion = "Máximo 500 caracteres";
    }

    if (!formData.precio || formData.precio < 0) {
      newErrors.precio = "Precio debe ser mayor o igual a 0";
    } else if (formData.precio > 999999.99) {
      newErrors.precio = "Precio máximo 999,999.99";
    }

    if (!formData.categoriaId) {
      newErrors.categoriaId = "Categoría es requerida";
    }

    if (formData.imagenUrl && formData.imagenUrl.length > 0) {
      try {
        new URL(formData.imagenUrl);
      } catch {
        newErrors.imagenUrl = "URL inválida";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await onSubmit(formData);
      onClose();
    } catch {
      // Error handled by onSubmit
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === "checkbox";
    const checkboxValue = isCheckbox ? (e.target as HTMLInputElement).checked : false;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseFloat(value) || 0 : isCheckbox ? checkboxValue : (value ?? ""),
    }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-stone-900">
            {editingProducto ? `Editar Producto` : "Nuevo Producto"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
            aria-label="Cerrar"
          >
            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="nombre" className="block text-sm font-medium text-stone-700 mb-1.5">
              Nombre *
            </label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              maxLength={100}
              required
              value={formData.nombre}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.nombre ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="Ej: Ceviche Mixto"
            />
            {errors.nombre && <p className="mt-1 text-sm text-rose-600">{errors.nombre}</p>}
          </div>

          <div>
            <label htmlFor="descripcion" className="block text-sm font-medium text-stone-700 mb-1.5">
              Descripción
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              maxLength={500}
              value={formData.descripcion ?? ""}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              rows={3}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.descripcion ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="Descripción opcional..."
            />
            {errors.descripcion && <p className="mt-1 text-sm text-rose-600">{errors.descripcion}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="precio" className="block text-sm font-medium text-stone-700 mb-1.5">
                Precio *
              </label>
              <input
                id="precio"
                name="precio"
                type="number"
                step="0.01"
                min="0"
                max="999999.99"
                required
                value={formData.precio}
                onChange={handleChange}
                disabled={!canWrite || isLoading}
                className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                  errors.precio ? "border-rose-500" : "border-stone-300"
                } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
                placeholder="0.00"
              />
              {errors.precio && <p className="mt-1 text-sm text-rose-600">{errors.precio}</p>}
            </div>

            <div>
              <label htmlFor="categoriaId" className="block text-sm font-medium text-stone-700 mb-1.5">
                Categoría *
              </label>
              <select
                id="categoriaId"
                name="categoriaId"
                required
                value={formData.categoriaId}
                onChange={handleChange}
                disabled={!canWrite || isLoading}
                className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                  errors.categoriaId ? "border-rose-500" : "border-stone-300"
                } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              >
                <option value="">Seleccionar categoría</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
              {errors.categoriaId && <p className="mt-1 text-sm text-rose-600">{errors.categoriaId}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="imagenUrl" className="block text-sm font-medium text-stone-700 mb-1.5">
              URL de imagen (opcional)
            </label>
            <input
              id="imagenUrl"
              name="imagenUrl"
              type="url"
              value={formData.imagenUrl ?? ""}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.imagenUrl ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="https://ejemplo.com/imagen.jpg"
            />
            {errors.imagenUrl && <p className="mt-1 text-sm text-rose-600">{errors.imagenUrl}</p>}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="disponible"
              name="disponible"
              type="checkbox"
              checked={formData.disponible}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className="size-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="disponible" className="text-sm font-medium text-stone-700 cursor-pointer">
              Disponible para venta
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canWrite || isLoading}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Guardando..." : editingProducto ? "Actualizar" : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}