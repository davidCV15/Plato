import type { Mesa } from "@plato/shared";
import { mesaEstadoLabels, type MesaEstado } from "@plato/shared";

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
}

export function MesaCard({ mesa }: MesaCardProps) {
  const estado = styles[mesa.estado];

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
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
    </article>
  );
}
