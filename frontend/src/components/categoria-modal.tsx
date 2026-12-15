"use client";

import { useEffect, useState } from "react";
import { type Categoria, type CreateCategoriaInput, type UpdateCategoriaInput } from "@plato/shared";
import { hasPermission } from "@/lib/auth";
import { useAuth } from "@/lib/auth";

interface CategoriaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCategoriaInput | UpdateCategoriaInput) => Promise<void>;
  editingCategoria: Categoria | null;
  isLoading: boolean;
}

export function CategoriaModal({ isOpen, onClose, onSubmit, editingCategoria, isLoading }: CategoriaModalProps) {
  const { user } = useAuth();
  const canWrite = user ? hasPermission(user, "productos:write") : false;

  const [formData, setFormData] = useState<CreateCategoriaInput | UpdateCategoriaInput>({
    nombre: "",
    descripcion: "",
    orden: 0,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CreateCategoriaInput, string>>>({});

  useEffect(() => {
    if (isOpen) {
      if (editingCategoria) {
        setFormData({
          nombre: editingCategoria.nombre,
          descripcion: editingCategoria.descripcion ?? "",
          orden: editingCategoria.orden,
        });
      } else {
        setFormData({ nombre: "", descripcion: "", orden: 0 });
      }
      setErrors({});
    }
  }, [isOpen, editingCategoria]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof CreateCategoriaInput, string>> = {};

    if (!formData.nombre || formData.nombre.trim().length === 0) {
      newErrors.nombre = "Nombre es requerido";
    } else if (formData.nombre.length > 50) {
      newErrors.nombre = "Máximo 50 caracteres";
    }

    if (formData.descripcion && formData.descripcion.length > 300) {
      newErrors.descripcion = "Máximo 300 caracteres";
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
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseInt(value) || 0 : (value ?? ""),
    }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-stone-900">
            {editingCategoria ? `Editar Categoría` : "Nueva Categoría"}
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
              maxLength={50}
              required
              value={formData.nombre}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.nombre ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="Ej: Entradas, Platos Fuertes..."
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
              maxLength={300}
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

          <div>
            <label htmlFor="orden" className="block text-sm font-medium text-stone-700 mb-1.5">
              Orden de visualización
            </label>
            <input
              id="orden"
              name="orden"
              type="number"
              min="0"
              value={formData.orden}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${!canWrite ? "bg-stone-50 cursor-not-allowed" : "border-stone-300"}`}
              placeholder="0"
            />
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
              {isLoading ? "Guardando..." : editingCategoria ? "Actualizar" : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}