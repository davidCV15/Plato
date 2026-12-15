"use client";

import { useEffect, useState } from "react";
import { mesaEstadoLabels, type MesaEstado } from "@plato/shared";
import { MesaCard } from "@/components/mesa-card";
import { StatCard } from "@/components/stat-card";
import { getMesasClient } from "@/lib/api";
import { formatCOP } from "@/lib/format";
import { useAuth } from "@/lib/auth";

const legendDots: Record<MesaEstado, string> = {
  libre: "bg-emerald-500",
  ocupada: "bg-amber-500",
  por_cobrar: "bg-rose-500",
  reservada: "bg-sky-500",
  fuera_de_servicio: "bg-stone-400",
};

const pedidosCocina = [
  {
    mesa: 1,
    detalle: "Bandeja paisa x1 · Limonada x2",
    estado: "En preparación",
    tone: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  {
    mesa: 5,
    detalle: "Ceviche x2 · Agua x2",
    estado: "Listo",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  {
    mesa: 7,
    detalle: "Hamburguesa x1 · Papas x1",
    estado: "Pendiente",
    tone: "bg-stone-100 text-stone-600 ring-stone-500/20",
  },
];

const cajaTurno = [
  { label: "Ventas del día", value: 1842000 },
  { label: "Propinas", value: 96400 },
  { label: "Efectivo", value: 720000 },
  { label: "Tarjeta", value: 1122000 },
];

export default function HomePage() {
  const { user, isLoading: authLoading } = useAuth();
  const [mesas, setMesas] = useState<Array<{
    id: string;
    numero: number;
    capacidad: number;
    zona: string;
    estado: "libre" | "ocupada" | "por_cobrar" | "reservada" | "fuera_de_servicio";
    mesero: string | null;
  }>>([]);
  const [source, setSource] = useState<"api" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);

  const loadMesas = async () => {
    setIsLoading(true);
    const result = await getMesasClient();
    setMesas(result.mesas);
    setSource(result.source);
    setIsLoading(false);
  };

  useEffect(() => {
    loadMesas();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  const total = mesas.length;
  const libres = mesas.filter((mesa) => mesa.estado === "libre").length;
  const ocupadas = mesas.filter((mesa) => mesa.estado === "ocupada").length;
  const porCobrar = mesas.filter((mesa) => mesa.estado === "por_cobrar").length;
  const fueraDeServicio = mesas.filter((mesa) => mesa.estado === "fuera_de_servicio").length;

  const hoy = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const fecha = hoy.charAt(0).toUpperCase() + hoy.slice(1);

  const totalCaja = cajaTurno[0].value + cajaTurno[1].value;

  return (
    <div id="operacion" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-600/20">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              MVP · Fase 1
            </span>
            <span className="text-xs text-stone-500">{fecha}</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            Panel de operación
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Estado del salón, pedidos en cocina y caja del turno.
          </p>
        </div>
        <a
          href="#mesas"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          Ver mesas
        </a>
      </div>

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
          Conectado a la API en vivo · {total} mesas cargadas desde el servidor
        </div>
      )}

      <section
        aria-label="Indicadores del salón"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <StatCard
          label="Mesas ocupadas"
          value={`${ocupadas}/${total}`}
          hint={`${porCobrar} por cobrar`}
          tone="amber"
        />
        <StatCard
          label="Mesas libres"
          value={String(libres)}
          hint="Listas para recibir clientes"
          tone="emerald"
        />
        <StatCard
          label="Por cobrar"
          value={String(porCobrar)}
          hint="Cuentas pendientes de cierre"
          tone="rose"
        />
        <StatCard
          label="Fuera de servicio"
          value={String(fueraDeServicio)}
          hint="Requieren atención"
          tone="stone"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section
          id="mesas"
          className="rounded-2xl border border-stone-200 bg-white/70 p-5 shadow-sm lg:col-span-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Mapa de mesas</h2>
              <p className="text-xs text-stone-500">
                {total} mesas · {libres} disponibles
              </p>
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

          <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-3">
            {mesas.map((mesa) => (
              <MesaCard key={mesa.id} mesa={mesa} />
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section
            id="cocina"
            className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Cocina / Barra</h2>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                {pedidosCocina.length} activos
              </span>
            </div>
            <ul className="mt-4 space-y-3">
              {pedidosCocina.map((pedido) => (
                <li
                  key={pedido.mesa}
                  className="rounded-xl border border-stone-100 bg-stone-50/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-800">Mesa {pedido.mesa}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${pedido.tone}`}
                    >
                      {pedido.estado}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">{pedido.detalle}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-stone-400">
              Vista de demostración — se conectará al flujo de pedidos.
            </p>
          </section>

          <section id="caja" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">Caja del turno</h2>
              <span className="text-[11px] text-stone-500">08:00 · Laura M.</span>
            </div>
            <dl className="mt-4 space-y-2">
              {cajaTurno.map((item) => (
                <div key={item.label} className="flex items-center justify-between text-sm">
                  <dt className="text-stone-500">{item.label}</dt>
                  <dd className="font-medium tabular-nums text-stone-800">
                    {formatCOP(item.value)}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex items-center justify-between border-t border-dashed border-stone-200 pt-3 text-sm font-semibold text-stone-900">
              <span>Total</span>
              <span className="tabular-nums">{formatCOP(totalCaja)}</span>
            </div>
            <p className="mt-3 text-[11px] text-stone-400">Datos de demostración.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
