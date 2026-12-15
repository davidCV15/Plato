"use client";

import type { Mesa, MesaEstado } from "@plato/shared";
import { mesaEstadoLabels, MESA_ESTADOS } from "@plato/shared";

const styles: Record<MesaEstado, { dot: string; badge: string }> = {
  libre: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  ocupada: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  por_cobrar: {
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
  },
  reservada: {
    dot: "bg-sky-500",
    badge: "bg-sky-50 text-sky-700 ring-sky-600/20",
  },
  fuera_de_servicio: {
    dot: "bg-stone-400",
    badge: "bg-stone-100 text-stone-600 ring-stone-500/20",
  },
};

interface MesaCardProps {
  mesa: Mesa;
  onClick?: () => void;
  onEstadoChange?: (nuevoEstado: MesaEstado) => void;
  onDelete?: () => void;
  isLoading?: boolean;
}

export function MesaCard({ mesa, onClick, onEstadoChange, onDelete, isLoading }: MesaCardProps) {
  const estado = styles[mesa.estado];
  const isInteractive = onClick || onEstadoChange || onDelete;

  const handleEstadoClick = (e: React.MouseEvent, nuevoEstado: MesaEstado) => {
    e.stopPropagation();
    onEstadoChange?.(nuevoEstado);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.();
  };

  return (
    <article
      className={`rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition ${isInteractive ? "hover:-translate-y-0.5 hover:shadow-md cursor-pointer" : ""} ${isLoading ? "opacity-50 pointer-events-none" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600">
          <span className={`size-2 rounded-full ${estado.dot}`} />
          {mesaEstadoLabels[mesa.estado]}
        </span>
        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-500">
          {mesa.zona}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Mesa</p>
          <p className="text-3xl font-semibold leading-none text-stone-900">{mesa.numero}</p>
        </div>
        <span className={`rounded-lg px-2 py-1 text-[11px] font-medium ring-1 ${estado.badge}`}>
          {mesa.capacidad} pers.
        </span>
      </div>

      <p className="mt-3 truncate text-xs text-stone-500">
        {mesa.mesero ? `Mesero: ${mesa.mesero}` : "Sin mesero asignado"}
      </p>

      {isInteractive && (
        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-stone-100">
          {onEstadoChange && (
            <div className="flex-1">
              <select
                value={mesa.estado}
                onChange={(e) => handleEstadoClick(e as unknown as React.MouseEvent<Element>, e.target.value as MesaEstado)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              >
                {(MESA_ESTADOS as readonly MesaEstado[]).map((estado) => (
                  <option key={estado} value={estado}>
                    {mesaEstadoLabels[estado]}
                  </option>
                ))}
              </select>
            </div>
          )}
          {onDelete && (
            <button
              onClick={handleDeleteClick}
              className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition"
              aria-label={`Eliminar mesa ${mesa.numero}`}
            >
              <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      )}
    </article>
  );
}