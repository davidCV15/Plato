"use client";

import { useEffect, useState } from "react";
import { type Mesa, type CreateMesaInput, type UpdateMesaInput, type MesaEstado, mesaEstadoLabels, MESA_ESTADOS } from "@plato/shared";
import { MesaCard } from "@/components/mesa-card";
import { MesaModal } from "@/components/mesa-modal";
import { StatCard } from "@/components/stat-card";
import { getMesasClient, createMesa, updateMesa, updateMesaEstado, deleteMesa } from "@/lib/api";
import { useAuth, hasPermission } from "@/lib/auth";

const legendDots: Record<MesaEstado, string> = {
  libre: "bg-emerald-500",
  ocupada: "bg-amber-500",
  por_cobrar: "bg-rose-500",
  reservada: "bg-sky-500",
  fuera_de_servicio: "bg-stone-400",
};

export default function MesasPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [meseros, setMeseros] = useState<Array<{ id: string; nombre: string }>>([]);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMesa, setEditingMesa] = useState<Mesa | null>(null);

  const canWrite = user ? hasPermission(user, "mesas:write") : false;

  const loadMesas = async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await getMesasClient();
      setMesas(result.mesas);
      setSource(result.source);
    } catch (err) {
      setError("Error al cargar mesas");
    } finally {
      setIsLoading(false);
    }
  };

  const loadMeseros = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/v1/mesas`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("plato_access")}`,
        },
      });
      if (response.ok) {
        const body = await response.json();
        // Extract unique meseros from mesas
        const uniqueMeseros = Array.from(
          new Map(body.data.map((m: Mesa) => m.mesero ? [m.mesero, m.mesero] : null).filter(Boolean)).values()
        ).map((nombre, index) => ({ id: `mesero-${index}`, nombre: nombre as string }));
        setMeseros(uniqueMeseros);
      }
    } catch {
      // Ignore error, meseros will be empty
    }
  };

  useEffect(() => {
    loadMesas();
    loadMeseros();
  }, []);

  const handleCreate = async (data: CreateMesaInput) => {
    setIsSubmitting(true);
    setError("");
    try {
      const newMesa = await createMesa(data);
      setMesas((prev) => [...prev, newMesa].sort((a, b) => a.numero - b.numero));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear mesa");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data: UpdateMesaInput) => {
    if (!editingMesa) return;
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await updateMesa(editingMesa.id, data);
      setMesas((prev) => prev.map((m) => (m.id === editingMesa.id ? updated : m)).sort((a, b) => a.numero - b.numero));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar mesa");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (data: CreateMesaInput | UpdateMesaInput) => {
    if (editingMesa) {
      await handleUpdate(data as UpdateMesaInput);
    } else {
      await handleCreate(data as CreateMesaInput);
    }
  };

  const handleEstadoChange = async (mesa: Mesa, nuevoEstado: MesaEstado) => {
    setIsSubmitting(true);
    setError("");
    try {
      const updated = await updateMesaEstado(mesa.id, nuevoEstado);
      setMesas((prev) => prev.map((m) => (m.id === mesa.id ? updated : m)).sort((a, b) => a.numero - b.numero));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar estado");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (mesa: Mesa) => {
    if (!confirm(`¿Eliminar mesa #${mesa.numero}? Esta acción no se puede deshacer.`)) return;
    setIsSubmitting(true);
    setError("");
    try {
      await deleteMesa(mesa.id);
      setMesas((prev) => prev.filter((m) => m.id !== mesa.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar mesa");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateModal = () => {
    setEditingMesa(null);
    setIsModalOpen(true);
  };

  const openEditModal = (mesa: Mesa) => {
    setEditingMesa(mesa);
    setIsModalOpen(true);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  const total = mesas.length;
  const libres = mesas.filter((m) => m.estado === "libre").length;
  const ocupadas = mesas.filter((m) => m.estado === "ocupada").length;
  const porCobrar = mesas.filter((m) => m.estado === "por_cobrar").length;
  const fueraDeServicio = mesas.filter((m) => m.estado === "fuera_de_servicio").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            Gestión de Mesas
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Crea, edita y organiza las mesas del salón
          </p>
        </div>
        {canWrite && (
          <button
            onClick={openCreateModal}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            Nueva Mesa
          </button>
        )}
      </div>

      {/* Source indicator */}
      {source === "demo" ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <span aria-hidden="true">⚠️</span>
          <p>
            La API no está disponible: se muestran datos de demostración. Inicia el servidor con{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">pnpm dev:api</code> para
            ver datos en vivo.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-emerald-700">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Conectado a la API en vivo · {total} mesas
        </div>
      )}

      {/* Error toast */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            ×
          </button>
        </div>
      )}

      {/* Stats */}
      <section aria-label="Indicadores de mesas" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Ocupadas" value={`${ocupadas}/${total}`} hint={`${porCobrar} por cobrar`} tone="amber" />
        <StatCard label="Libres" value={String(libres)} hint="Listas para recibir" tone="emerald" />
        <StatCard label="Por cobrar" value={String(porCobrar)} hint="Cuentas pendientes" tone="rose" />
        <StatCard label="Fuera de servicio" value={String(fueraDeServicio)} hint="Requieren atención" tone="stone" />
      </section>

      {/* Mesas Grid */}
      <section className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">Mapa de Mesas</h2>
            <p className="text-xs text-stone-500">{total} mesas · {libres} disponibles</p>
          </div>
          <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500 md:flex">
            {(Object.keys(legendDots) as MesaEstado[]).map((estado) => (
              <span key={estado} className="inline-flex items-center gap-1">
                <span className={`size-1.5 rounded-full ${legendDots[estado]}`} />
                {mesaEstadoLabels[estado]}
              </span>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-stone-200 bg-white p-4 animate-pulse space-y-3">
                <div className="h-4 w-1/4 bg-stone-200 rounded" />
                <div className="h-8 w-1/2 bg-stone-200 rounded" />
                <div className="h-3 w-3/4 bg-stone-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {mesas.map((mesa) => (
              <MesaCard
                key={mesa.id}
                mesa={mesa}
                onClick={() => canWrite && openEditModal(mesa)}
                onEstadoChange={canWrite ? (nuevoEstado) => handleEstadoChange(mesa, nuevoEstado) : undefined}
                onDelete={canWrite ? () => handleDelete(mesa) : undefined}
                isLoading={isSubmitting}
              />
            ))}
            {mesas.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-stone-500">
                <svg className="size-12 text-stone-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <p className="text-sm">No hay mesas registradas</p>
                {canWrite && (
                  <button
                    onClick={openCreateModal}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Crear primera mesa
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modal */}
      <MesaModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingMesa(null); }}
        onSubmit={handleSubmit}
        editingMesa={editingMesa}
        meseros={meseros}
        isLoading={isSubmitting}
      />
    </div>
  );
}