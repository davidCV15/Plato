"use client";

import { useEffect, useState } from "react";
import { type Mesa, type CreateMesaInput, type UpdateMesaInput, type MesaEstado, mesaEstadoLabels, MESA_ESTADOS } from "@plato/shared";
import { hasPermission } from "@/lib/auth";
import { useAuth } from "@/lib/auth";

interface MesaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateMesaInput | UpdateMesaInput) => Promise<void>;
  editingMesa: Mesa | null;
  meseros: Array<{ id: string; nombre: string }>;
  isLoading: boolean;
}

export function MesaModal({ isOpen, onClose, onSubmit, editingMesa, meseros, isLoading }: MesaModalProps) {
  const { user } = useAuth();
  const canWrite = user ? hasPermission(user, "mesas:write") : false;

  const [formData, setFormData] = useState<CreateMesaInput | UpdateMesaInput>({
    numero: 1,
    capacidad: 4,
    zona: "Salón",
    estado: "libre",
    meseroId: null,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CreateMesaInput, string>>>({});

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (editingMesa) {
        setFormData({
          numero: editingMesa.numero,
          capacidad: editingMesa.capacidad,
          zona: editingMesa.zona,
          estado: editingMesa.estado,
          meseroId: null, // We'd need to map mesero name to ID
        });
      } else {
        // Default values for new mesa
        setFormData({
          numero: 1,
          capacidad: 4,
          zona: "Salón",
          estado: "libre",
          meseroId: null,
        });
      }
      setErrors({});
    }
  }, [isOpen, editingMesa]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof CreateMesaInput, string>> = {};

    if (!formData.numero || formData.numero < 1) {
      newErrors.numero = "Número debe ser mayor a 0";
    }
    if (!formData.capacidad || formData.capacidad < 1 || formData.capacidad > 20) {
      newErrors.capacidad = "Capacidad entre 1 y 20";
    }
    if (!formData.zona || formData.zona.trim().length === 0) {
      newErrors.zona = "Zona es requerida";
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
    } catch (err) {
      // Error handled by onSubmit
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "numero" || name === "capacidad" ? parseInt(value) || 0 : value,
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
            {editingMesa ? `Editar Mesa #${editingMesa.numero}` : "Nueva Mesa"}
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
            <label htmlFor="numero" className="block text-sm font-medium text-stone-700 mb-1.5">
              Número de mesa *
            </label>
            <input
              id="numero"
              name="numero"
              type="number"
              min="1"
              required
              value={formData.numero}
              onChange={handleChange}
              disabled={!!editingMesa || !canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.numero ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="Ej: 12"
            />
            {errors.numero && <p className="mt-1 text-sm text-rose-600">{errors.numero}</p>}
          </div>

          <div>
            <label htmlFor="capacidad" className="block text-sm font-medium text-stone-700 mb-1.5">
              Capacidad *
            </label>
            <input
              id="capacidad"
              name="capacidad"
              type="number"
              min="1"
              max="20"
              required
              value={formData.capacidad}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.capacidad ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              placeholder="Ej: 4"
            />
            {errors.capacidad && <p className="mt-1 text-sm text-rose-600">{errors.capacidad}</p>}
          </div>

          <div>
            <label htmlFor="zona" className="block text-sm font-medium text-stone-700 mb-1.5">
              Zona *
            </label>
            <select
              id="zona"
              name="zona"
              required
              value={formData.zona}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${
                errors.zona ? "border-rose-500" : "border-stone-300"
              } ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
            >
              <option value="">Seleccionar zona</option>
              <option value="Salón">Salón</option>
              <option value="Terraza">Terraza</option>
              <option value="Barra">Barra</option>
              <option value="Privado">Privado</option>
            </select>
            {errors.zona && <p className="mt-1 text-sm text-rose-600">{errors.zona}</p>}
          </div>

          {!editingMesa && (
            <div>
              <label htmlFor="estado" className="block text-sm font-medium text-stone-700 mb-1.5">
                Estado inicial
              </label>
              <select
                id="estado"
                name="estado"
                value={formData.estado}
                onChange={handleChange}
                disabled={!canWrite || isLoading}
                className={`w-full rounded-xl border border-stone-300 px-4 py-2.5 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
              >
                {(MESA_ESTADOS as readonly MesaEstado[]).map((estado) => (
                  <option key={estado} value={estado}>
                    {mesaEstadoLabels[estado]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="meseroId" className="block text-sm font-medium text-stone-700 mb-1.5">
              Mesero asignado
            </label>
            <select
              id="meseroId"
              name="meseroId"
              value={formData.meseroId ?? ""}
              onChange={handleChange}
              disabled={!canWrite || isLoading}
              className={`w-full rounded-xl border px-4 py-2.5 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition ${!canWrite ? "bg-stone-50 cursor-not-allowed" : ""}`}
            >
              <option value="">Sin mesero</option>
              {meseros.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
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
              {isLoading ? "Guardando..." : editingMesa ? "Actualizar" : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}